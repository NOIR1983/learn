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
        [Serializable] public class Item { public GameObject target; public string[] groups = new string[0]; public bool[] table = new bool[0]; }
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

        [Header("山顶与出村")] public Vector3 village; public float watch = 1.5f, idle = 10f; public string[] order = new string[0]; public Area leave = new Area(); public float stay = 2f;
        [Tooltip("停车坪背后那段路，从坪边往外排；没到过社坛走出 turnAt 米就原地掉头")] public Vector3[] turnBack = new Vector3[0]; public float turnAt = 8f;
        [Tooltip("可空：绳桩一响、黑里绳拖过石阶")] public AudioSource ropeKnock, ropeDrag;
        bool letGo; float watched, idled, since, dark, atCar, gone; Vector3 last;

        void Start() { Apply(); }

        void Update()
        {
            if (player == null || eye == null) return; var p = transform.InverseTransformPoint(player.position);
            if (topDoor != null && topDoor.open) topOpened = true;
            if (!staged && stage.Has(p, 0f, .4f, 1.5f)) staged = true;
            if (!shrined && shrine.Has(p, 0f, .4f, 1.5f)) shrined = true;
            foreach (var r in rooms) if (!seen.Contains(r.name)) foreach (var a in r.areas) if (a.Has(p, .2f, .3f, .45f)) { seen.Add(r.name); break; }
            bool any = Summit(p); if (Leave(p)) return;
            foreach (var g in groups)
            {
                bool to = g.flag == -1 ? slab != null && !slab.up : g.done || Ready(g, p); if (to == g.done) continue;
                g.done = to; any = true; if (to && g.opensDoor != null) g.opensDoor.open = true;
            }
            if (any) Apply();
        }

        /// 站定、朝着村子看够时间，绳一下全松，灯从近到远每半秒灭一盏。没看够就下山，照旧等看不见时才换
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
                if (g.done) continue; bool rope = g.id == "rope" || g.id.StartsWith("rope:"), lamp = g.id.StartsWith("lamp:"); if (!rope && !lamp) continue;
                int k = lamp ? Array.IndexOf(order, g.id) : -1; if (since > (k < 0 ? .45f : 1.2f + .5f * k)) { g.done = true; any = true; }
            }
            // 村里的灯灭尽，隔两秒，对岸山嘴亮起两点车灯
            if (since > 3.2f + .5f * order.Length) foreach (var g in groups) if (g.id == "lit" && !g.done && IsDone("car")) { g.done = true; any = true; }
            return any;
        }

        /// 没到过社坛就往来处走：雾里原地掉个头，出来还是停车处
        void TurnBack(Vector3 p)
        {
            if (shrined || turnBack.Length < 2) return; float best = float.MaxValue, s = 0f, run = 0f;
            for (int i = 0; i < turnBack.Length; i++) { if (i > 0) run += Vector3.Distance(turnBack[i], turnBack[i - 1]); var d = turnBack[i] - p; d.y = 0f; if (d.sqrMagnitude < best) { best = d.sqrMagnitude; s = run; } }
            if (best < 25f && s > turnAt + 4f && s > gone) player.Rotate(0f, 180f, 0f); gone = s;
        }

        /// 到过社坛，走到山嘴的车旁站上一会儿：四秒淡黑，然后可以再走一次（重新载入场景就是整局重置）
        bool Leave(Vector3 p)
        {
            TurnBack(p); atCar = shrined && IsDone("lit") && IsDone("bench") && leave.Has(p, 0f, 1f, 2f) ? atCar + Time.deltaTime : 0f;
            if (dark <= 0f && atCar < stay) return false; if (dark <= 0f && ropeDrag != null) ropeDrag.PlayDelayed(2.6f); dark += Time.deltaTime;
            if (dark > 4f) { var w = player.GetComponent<VillageWalker>(); if (w != null) w.enabled = false; } if (dark > 7f) { Cursor.lockState = CursorLockMode.None; Cursor.visible = true; } return true;
        }

        void OnGUI()
        {
            if (dark <= 0f) return; float w = Screen.width, h = Screen.height; GUI.color = new Color(0f, 0f, 0f, Mathf.SmoothStep(0f, 1f, dark / 4f)); GUI.DrawTexture(new Rect(0f, 0f, w, h), Texture2D.whiteTexture); GUI.color = Color.white;
            if (dark < 7f) return; var s = new GUIStyle(GUI.skin.label) { fontSize = 40, alignment = TextAnchor.MiddleCenter }; GUI.Label(new Rect(0f, h * .36f, w, 60f), "雾中老村", s);
            if (GUI.Button(new Rect(w * .5f - 80f, h * .36f + 90f, 160f, 44f), "再走一次")) SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex);
        }

        bool Ready(Group g, Vector3 p)
        {
            if (g.flag == 3 && !shrined || letGo && (g.id.StartsWith("lamp:") || g.id == "lit") || !letGo && g.id.StartsWith("rope") && shrine.Has(p, 0f, .4f, 1.5f)) return false;      // 人还在坛上，绳只会当面落
            if (g.flag == 1 && !topOpened || g.flag == 2 && !staged || g.flag == 3 && !shrined) return false;
            if (!string.IsNullOrEmpty(g.room) && !seen.Contains(g.room)) return false;
            foreach (var n in g.needs) if (!IsDone(n)) return false;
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
            foreach (var i in items)
            {
                if (i.target == null || i.table.Length == 0) continue; int n = 0; for (int k = 0; k < i.groups.Length; k++) if (IsDone(i.groups[k])) n |= 1 << k;
                i.target.SetActive(n < i.table.Length && i.table[n]);
            }
        }

        /// 0 初始，1 开过顶门，2 上过戏台，3 到过社坛（绳松）。2、3 算四处屋子都进过
        public void Set(int state)
        {
            letGo = false; watched = idled = since = dark = atCar = gone = 0f; topOpened = state > 0; staged = state > 1; shrined = state > 2; if (topDoor != null) topDoor.open = topOpened; seen.Clear(); if (state > 1) foreach (var r in rooms) seen.Add(r.name);
            foreach (var g in groups) { if (g.flag == -1) continue; g.done = state >= g.flag && (string.IsNullOrEmpty(g.room) || state > 1); if (g.done && g.opensDoor != null) g.opensDoor.open = true; }
            Apply();
        }
        [ContextMenu("状态 0 初始")] void Set0() { Set(0); }
        [ContextMenu("状态 1 开过顶门")] void Set1() { Set(1); }
        [ContextMenu("状态 2 上过戏台")] void Set2() { Set(2); }
        [ContextMenu("状态 3 到过社坛")] void Set3() { Set(3); }
    }
}
