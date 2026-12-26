using System;
using UnityEngine;

namespace WuCun
{
    /// 剧情状态：墙和路不动，只换物件，而且只在玩家看不见时换。
    /// 组件右键菜单可以直接切到三种状态，方便截图。
    public class VillageStory : MonoBehaviour
    {
        [Serializable] public class Item { public GameObject target; public string group; public bool after; }
        [Serializable] public class Group { public string id, needs; public int flag; public Vector3[] hidden = new Vector3[0]; public VillageDoor opensDoor; public bool done; }

        public Transform player; public Camera eye; public VillageDoor topDoor;
        [Tooltip("戏台台面中心与沿宽、沿深的半长，场景根的本地坐标")] public Vector3 stage, stageHalfWidth, stageHalfDepth;
        public Item[] items = new Item[0]; public Group[] groups = new Group[0];
        public bool topOpened, staged;

        void Start() { Apply(); }

        void Update()
        {
            if (player == null || eye == null) return;
            if (topDoor != null && topDoor.open) topOpened = true;
            if (!staged && OnStage(transform.InverseTransformPoint(player.position))) staged = true;
            bool any = false; foreach (var g in groups) if (!g.done && Ready(g)) { g.done = any = true; if (g.opensDoor != null) g.opensDoor.open = true; }
            if (any) Apply();
        }

        bool OnStage(Vector3 p)
        {
            var d = p - stage; if (d.y < -.4f || d.y > 1.5f) return false;
            return Mathf.Abs(Vector3.Dot(d, stageHalfWidth.normalized)) < stageHalfWidth.magnitude && Mathf.Abs(Vector3.Dot(d, stageHalfDepth.normalized)) < stageHalfDepth.magnitude;
        }

        bool Ready(Group g)
        {
            if (!(g.flag == 1 ? topOpened : staged)) return false;
            if (!string.IsNullOrEmpty(g.needs) && !IsDone(g.needs)) return false;
            foreach (var h in g.hidden) if (!Hidden(transform.TransformPoint(h))) return false;
            return true;
        }

        bool IsDone(string id) { foreach (var g in groups) if (g.id == id) return g.done; return false; }

        /// 七米以内一律算看得见；三十米以外（雾里）、视野之外、隔着墙，算看不见。
        bool Hidden(Vector3 t)
        {
            var from = eye.transform.position; var d = t - from; if (d.magnitude < 7f) return false;
            var f = eye.transform.forward; f.y = 0f; d.y = 0f; if (d.magnitude > 30f) return true;
            if (Vector3.Dot(f.normalized, d.normalized) < .3f) return true;
            RaycastHit hit; return Physics.Linecast(from, t, out hit) && Vector3.Distance(hit.point, t) > 1.6f;     // 1.6 米内可能是物件自己
        }

        public void Apply()
        {
            foreach (var i in items) if (i.target != null) i.target.SetActive(IsDone(i.group) == i.after);
        }

        /// 0 初始，1 开过顶门，2 上过戏台
        public void Set(int state)
        {
            topOpened = state > 0; staged = state > 1; if (topDoor != null) topDoor.open = topOpened;
            foreach (var g in groups) { g.done = state >= g.flag; if (g.done && g.opensDoor != null) g.opensDoor.open = true; }
            Apply();
        }
        [ContextMenu("状态 0 初始")] void Set0() { Set(0); }
        [ContextMenu("状态 1 开过顶门")] void Set1() { Set(1); }
        [ContextMenu("状态 2 上过戏台")] void Set2() { Set(2); }
    }
}
