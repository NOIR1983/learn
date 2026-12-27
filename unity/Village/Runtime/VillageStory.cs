using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace WuCun
{
    /// 剧情状态：墙和路不动，只换物件，而且只在玩家看不见时换。
    /// 组件右键菜单可以直接切到四种状态，方便截图。
    public class VillageStory : MonoBehaviour
    {
        /// 几个开关的组合决定露不露面：第 i 个开关翻过就给序号加 2^i，查 table
        [Serializable] public class Item { public GameObject target; public string[] groups = new string[0]; public bool[] table = new bool[0]; [Tooltip("填了就跟着这盏灯亮灭，不查 table")] public string lamp; }
        /// 一盏灯。on：上山、到过戏台、松绳那一刻、下山亮不亮；off：绳落后第几秒灭、亮、灭…；flick：下山时亮几秒、灭几秒轮着来；house：屋里的灯，没被看着才换
        [Serializable] public class Lamp { public string id, name; public Vector3 at; public bool house; public bool[] on = new bool[4]; public float[] off = new float[0], flick = new float[0]; [NonSerialized] public bool lit, was, held, near, dead; [NonSerialized] public float t0 = -1f; }
        /// flag：0 不限，1 开过顶门，2 上过戏台，3 到过社坛，-1 跟着闸板；needs：要先翻的几组；room：要先进过的屋；
        /// hidden：这些点全看不见才翻；behind：只认背对着，因为亮瓦在雾外也看得见
        [Serializable] public class Group { public string id, room; public string[] needs = new string[0]; public int flag; public bool behind, done; public Vector3[] hidden = new Vector3[0]; public VillageDoor opensDoor; }
        /// 一块地面范围，场景根的本地坐标。side、fwd 是带半长的方向，y 从 fwd 负端的 y0 到正端的 y1
        [Serializable] public class Area
        {
            public Vector3 center, side, fwd; public float y0, y1;
            public bool Has(Vector3 p, float inset, float below, float above)
            {
                var d = p - center; float w = side.magnitude, l = fwd.magnitude, a = Vector3.Dot(d, side.normalized), b = Vector3.Dot(d, fwd.normalized); if (w < .01f || l < .01f || Mathf.Abs(a) > w - inset || Mathf.Abs(b) > l - inset) return false;
                float y = p.y - Mathf.Lerp(y0, y1, (b / l + 1f) * .5f); return y > -below && y < above;
            }
        }
        [Serializable] public class Room { public string name; public Area[] areas = new Area[0]; }

        public Transform player; public Camera eye; public VillageDoor topDoor, shutDoor; public VillageSlab slab;
        public Area stage = new Area(), shrine = new Area(), shut = new Area(); public Room[] rooms = new Room[0];
        public Item[] items = new Item[0]; public Group[] groups = new Group[0];
        public bool topOpened, staged, shrined; public List<string> seen = new List<string>();

        [Header("山顶与出村")] public Vector3 village; public float watch = 1.5f, idle = 10f; public Area leave = new Area(); 
        [Tooltip("停车坪背后那段路，从坪边往外排；没到过社坛走出 turnAt 米就原地掉头")] public Vector3[] turnBack = new Vector3[0]; public float turnAt = 8f;
        [Header("灯")] public Lamp[] lamps = new Lamp[0]; public float lampEnd = 12f, lampQuiet = 2f, lampNear = 8f, black = 1.5f, recover = 3f;
        [Tooltip("可空：绳松以后的随身微光；灯在眼前灭掉时先全黑，再慢慢回来")] public Light torch;
        bool lampsReady; float clock, snuffed = 99f, torchFull = -1f;
        [Tooltip("可空：绳桩一响、黑里绳拖过石阶")] public AudioSource ropeKnock, ropeDrag;
        bool letGo; float watched, idled, since, dark, gone; bool atCar, board; Vector3 last;

        void Start() { LampSet(0); Apply(); }

        void Update()
        {
            if (player == null || eye == null) return; var p = transform.InverseTransformPoint(player.position);
            if (topDoor != null && topDoor.open) topOpened = true;
            if (!staged && stage.Has(p, 0f, .4f, 1.5f)) staged = true;
            if (!shrined && shrine.Has(p, 0f, .4f, 1.5f)) shrined = true;
            foreach (var r in rooms) if (!seen.Contains(r.name)) foreach (var a in r.areas) if (a.Has(p, .2f, .3f, .45f)) { seen.Add(r.name); break; }
            bool any = Summit(p); if (Leave(p)) return; if (Lamps(p)) any = true; Eyes();
            foreach (var g in groups)
            {
                bool to = g.flag == -1 ? slab != null && !slab.up : g.done || Ready(g, p); if (to == g.done) continue;
                g.done = to; any = true; if (to && g.opensDoor != null) g.opensDoor.open = true;
            }
            if (any) Apply();
        }

        /// 站定、朝着村子看够时间，绳一下全松，灯照时刻表断断续续灭完。没看够就下山，照旧等看不见时才换
        bool Summit(Vector3 p)
        {
            float speed = (p - last).magnitude / Mathf.Max(Time.deltaTime, .001f); last = p; bool up = shrine.Has(p, 0f, .4f, 1.5f), any = false;
            if (up && !letGo)
            {
                var to = village - p; to.y = 0f; var f = transform.InverseTransformDirection(eye.transform.forward); f.y = 0f;
                var seesVillage = speed < .25f && Vector3.Dot(f.normalized, to.normalized) > .72f; idled += Time.deltaTime; if (seesVillage) watched += Time.deltaTime; if (watched > watch || idled > idle && seesVillage) { letGo = true; since = 0f; if (ropeKnock != null) ropeKnock.Play(); }
            }
            if (!letGo) return false; since += Time.deltaTime;
            foreach (var g in groups)
            {
                if (g.done) continue; bool rope = g.id == "rope" || g.id.StartsWith("rope:"); if (rope && since > .45f || g.id.StartsWith("dark:") && since > 3f) { g.done = true; any = true; }
            }
            // 村里的灯灭尽，隔两秒，对岸山嘴亮起两点车灯
            if (since > lampEnd + lampQuiet) foreach (var g in groups) if (g.id == "lit" && !g.done && IsDone("car")) { g.done = true; any = true; }
            return any;
        }

        /// 灯：与网页 layout.js 的 lampTick 同一套。上山只亮几盏；到过戏台后没被看着的陆续点上；松绳照 off 灭完；下山只剩三盏接触不良，走近过、再移开视线就永远灭了
        bool Lamps(Vector3 p)
        {
            bool any = false, up = shrine.Has(p, 0f, .4f, 1.5f); int ph = Slack ? 2 : staged ? 1 : 0; clock += Time.deltaTime; var f = transform.InverseTransformDirection(eye.transform.forward); f.y = 0f; f.Normalize();
            foreach (var l in lamps)
            {
                if (l.house) { if (l.lit != l.on[ph] && Unseen(l.at)) any |= Put(l, l.on[ph]); continue; }
                if (ph == 1 && !letGo && l.on[1] && !l.lit && !up && Unseen(l.at)) any |= Put(l, true);
                if (letGo && since <= lampEnd + .1f)
                {
                    if (l.off.Length == 0) continue; if (!l.held) { l.held = true; l.was = l.lit; } bool v = l.was, had = l.lit; foreach (var t in l.off) if (since >= t) v = !v;
                    any |= Put(l, l.was && v); if (had && !l.lit && since >= lampEnd) snuffed = 0f; continue;
                }
                if (ph < 2) continue; if (l.flick.Length == 0 || l.dead) { if (l.lit && (letGo || Unseen(l.at))) any |= Put(l, false); continue; }
                if (l.t0 < 0f) { if (!up && Unseen(l.at)) l.t0 = clock; continue; }
                var d = l.at - p; float r = d.magnitude; d.y = 0f; if (r < lampNear) l.near = true;
                if (l.near && (Vector3.Dot(f, d.normalized) < .3f || Unseen(l.at))) { l.dead = true; if (l.lit && r < 14f) snuffed = 0f; any |= Put(l, false); continue; }
                float sum = 0f; foreach (var t in l.flick) sum += t; float c = Mathf.Repeat(clock - l.t0, sum); bool on = false; for (int i = 0; i < l.flick.Length; i++) { if (c < l.flick[i]) { on = i % 2 == 0; break; } c -= l.flick[i]; }
                if (l.lit && !on && r < 12f) snuffed = 0f; any |= Put(l, on);
            }
            return any;
        }
        static bool Put(Lamp l, bool v) { if (l.lit == v) return false; l.lit = v; return true; }
        bool Lit(string id) { foreach (var l in lamps) if (l.id == id) return l.lit; return false; }
        void LampSet(int state)
        {
            lampsReady = true; clock = 0f; snuffed = 99f; int k = state < 2 ? 0 : state == 2 ? 1 : 3;
            foreach (var l in lamps) { l.held = l.near = l.dead = false; l.lit = l.on[k]; l.t0 = state > 2 && l.flick.Length > 0 ? 0f : -1f; }
        }
        /// 眼睛：灯在近处灭掉，先真黑，再慢慢看清脚边
        void Eyes()
        {
            if (torch == null) return; if (torchFull < 0f) torchFull = torch.intensity; snuffed += Time.deltaTime; torch.enabled = Slack; torch.intensity = torchFull * Mathf.SmoothStep(0f, 1f, (snuffed - black) / Mathf.Max(.01f, recover));
        }

        /// 走到车边按 E 上车才收场；不按就不结束
        public bool Board() { if (!atCar) return false; board = true; return true; }

        /// 没到过社坛就往来处走：雾里原地掉个头，出来还是停车处
        void TurnBack(Vector3 p)
        {
            if (shrined || turnBack.Length < 2) return; float best = float.MaxValue, s = 0f, run = 0f;
            for (int i = 0; i < turnBack.Length; i++) { if (i > 0) run += Vector3.Distance(turnBack[i], turnBack[i - 1]); var d = turnBack[i] - p; d.y = 0f; if (d.sqrMagnitude < best) { best = d.sqrMagnitude; s = run; } }
            if (best < 25f && s > turnAt + 4f && s > gone) player.Rotate(0f, 180f, 0f); gone = s;
        }

        /// 到过社坛，走到山嘴的车旁上了车：四秒淡黑，然后可以再走一次（重新载入场景就是整局重置）
        bool Leave(Vector3 p)
        {
            TurnBack(p); atCar = dark <= 0f && shrined && IsDone("lit") && IsDone("bench") && leave.Has(p, 0f, 1f, 2f);
            if (dark <= 0f && !board) return false; if (dark <= 0f && ropeDrag != null) ropeDrag.PlayDelayed(2.6f); dark += Time.deltaTime;
            if (dark > 4f) { var w = player.GetComponent<VillageWalker>(); if (w != null) w.enabled = false; } if (dark > 7f) { Cursor.lockState = CursorLockMode.None; Cursor.visible = true; } return true;
        }

        void OnGUI()
        {
            if (atCar) GUI.Label(new Rect(Screen.width * .5f - 60f, Screen.height * .82f, 120f, 30f), "上车（E）"); if (dark <= 0f) return; float w = Screen.width, h = Screen.height; GUI.color = new Color(0f, 0f, 0f, Mathf.SmoothStep(0f, 1f, dark / 4f)); GUI.DrawTexture(new Rect(0f, 0f, w, h), Texture2D.whiteTexture); GUI.color = Color.white;
            if (dark < 7f) return; var s = new GUIStyle(GUI.skin.label) { fontSize = 40, alignment = TextAnchor.MiddleCenter }; GUI.Label(new Rect(0f, h * .36f, w, 60f), "雾中老村", s);
            if (GUI.Button(new Rect(w * .5f - 80f, h * .36f + 90f, 160f, 44f), "再走一次")) SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex);
        }

        bool Ready(Group g, Vector3 p)
        {
            if (g.flag == 3 && !shrined || letGo && g.id == "lit" || !letGo && g.id.StartsWith("rope") && shrine.Has(p, 0f, .4f, 1.5f)) return false;      // 人还在坛上，绳只会当面落
            if (g.flag == 1 && !topOpened || g.flag == 2 && !staged || g.flag == 3 && !shrined) return false;
            if (!string.IsNullOrEmpty(g.room) && !seen.Contains(g.room)) return false;
            foreach (var n in g.needs) if (!IsDone(n)) return false;
            if (!letGo && g.id.StartsWith("dark:")) return true;       // 没在山顶看完就下来的：绳都松了，亮瓦跟着灭
            if (g.hidden.Length == 0 || shutDoor != null && !shutDoor.open && shut.Has(p, 0f, .5f, .7f)) return true;       // 关着大门站在祠堂里，外头都看不见
            foreach (var h in g.hidden) if (!Hidden(transform.TransformPoint(h), g.behind)) return false;
            return true;
        }

        /// 绳全松了没有；一个点眼下看不看得见。虫子换场要用
        public bool Slack { get { bool any = false; foreach (var g in groups) if (g.id == "rope" || g.id.StartsWith("rope:")) { if (!g.done) return false; any = true; } return any; } }
        public bool Unseen(Vector3 local) { return Hidden(transform.TransformPoint(local), false); }
        public bool IsDone(string id) { foreach (var g in groups) if (g.id == id) return g.done; return false; }

        /// 七米以内一律算看得见；三十米以外（雾里）、视野之外、隔着墙，算看不见。
        bool Hidden(Vector3 t, bool behind)
        {
            var from = eye.transform.position; var d = t - from; if (!behind && d.magnitude < 7f) return false;
            var f = eye.transform.forward; f.y = 0f; d.y = 0f; if (Vector3.Dot(f.normalized, d.normalized) < .3f) return true;
            if (behind) return false; if (d.magnitude > 30f) return true;
            RaycastHit hit; return Physics.Linecast(from, t, out hit) && Vector3.Distance(hit.point, t) > 1.6f;     // 1.6 米内可能是物件自己
        }

        public void Apply()
        {
            if (!lampsReady) LampSet(0);
            foreach (var i in items)
            {
                if (i.target == null) continue; if (!string.IsNullOrEmpty(i.lamp)) { i.target.SetActive(Lit(i.lamp)); continue; } if (i.table.Length == 0) continue; int n = 0; for (int k = 0; k < i.groups.Length; k++) if (IsDone(i.groups[k])) n |= 1 << k;
                i.target.SetActive(n < i.table.Length && i.table[n]);
            }
        }

        /// 0 初始，1 开过顶门，2 上过戏台，3 到过社坛（绳松）。2、3 算四处屋子都进过
        public void Set(int state)
        {
            letGo = false; watched = idled = since = dark = gone = 0f; atCar = board = false; topOpened = state > 0; staged = state > 1; shrined = state > 2; if (topDoor != null) topDoor.open = topOpened; seen.Clear(); if (state > 1) foreach (var r in rooms) seen.Add(r.name);
            foreach (var g in groups) { if (g.flag == -1) continue; g.done = state >= g.flag && (string.IsNullOrEmpty(g.room) || state > 1); if (g.done && g.opensDoor != null) g.opensDoor.open = true; }
            LampSet(state); Apply();
        }
        [ContextMenu("状态 0 初始")] void Set0() { Set(0); }
        [ContextMenu("状态 1 开过顶门")] void Set1() { Set(1); }
        [ContextMenu("状态 2 上过戏台")] void Set2() { Set(2); }
        [ContextMenu("状态 3 到过社坛")] void Set3() { Set(3); }
    }
}
