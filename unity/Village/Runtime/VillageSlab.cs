using UnityEngine;

namespace WuCun
{
    /// 过街楼的闸板和吊梯，同一根轴：升起来隔断楼面、街面通，梯子收成一块楼板；落下去楼面通、街面封死，梯子落到井台一侧。
    /// 挂在板槽位置的空物体上，本地 z 是巷子方向；board 是上下动的那块板。
    public class VillageSlab : MonoBehaviour
    {
        public Transform board; public float upY, downY, floorY; public bool up = true; public float riseSpeed = 2.2f, dropSpeed = 2.4f;
        [Header("吊梯")] public Transform ladderTop; public Transform ladderLow; public Collider ladderWalk, hatchWalk; public Vector3 ladderDir = Vector3.right; public float ladderAngle = 59f, ladderSlide = 1.27f, ladderSeconds = 1f;
        [Tooltip("绳柄位置与梯口，场景根的本地坐标")] public Vector3[] handles = new Vector3[0]; public VillageStory.Area hole = new VillageStory.Area();
        float height, t; Vector3 home, hinge; Quaternion topRot, lowRot; bool ready, was;

        void Awake() { Init(); }
        void Init()
        {
            if (ready || board == null) return; ready = true; home = board.position; height = up ? upY : downY; t = up ? 0f : 1f; was = !up;
            if (ladderTop != null) { hinge = ladderTop.position; topRot = ladderTop.rotation; } if (ladderLow != null) lowRot = ladderLow.rotation;
        }

        void Update()
        {
            Init(); if (board == null) return;
            float goal = up ? upY : downY; height = Mathf.MoveTowards(height, goal, (goal > height ? riseSpeed : dropSpeed) * Time.deltaTime);
            board.position = home + transform.up * (height - upY);
            if (was != up) { was = up; if (ladderWalk != null) ladderWalk.enabled = !up; if (hatchWalk != null) hatchWalk.enabled = up; }
            t = Mathf.MoveTowards(t, up ? 0f : 1f, Time.deltaTime / Mathf.Max(.05f, ladderSeconds)); float e = Mathf.SmoothStep(0f, 1f, t);
            var dir = transform.parent != null ? transform.parent.TransformDirection(ladderDir) : ladderDir; var q = Quaternion.AngleAxis(ladderAngle * e, Vector3.Cross(dir, -transform.up));      // 从水平往下转
            if (ladderTop != null) ladderTop.rotation = q * topRot;
            if (ladderLow != null) { ladderLow.rotation = q * lowRot; ladderLow.position = hinge + q * dir * (ladderSlide * e); }
        }

        /// 站在绳柄旁边、朝着它按 E。返回 true 就不要再去试别的门。
        public bool Use(Vector3 feet, Vector3 look)
        {
            var root = transform.parent; var p = root != null ? root.InverseTransformPoint(feet) : feet; var f = root != null ? root.InverseTransformDirection(look) : look; f.y = 0f; int n = -1;
            for (int i = 0; i < handles.Length && n < 0; i++) { var d = handles[i] - p; if (Mathf.Abs(d.y) > .7f) continue; d.y = 0f; if (d.magnitude < 1.15f && (d.magnitude < .35f || Vector3.Dot(f.normalized, d.normalized) > .4f)) n = i; }
            if (n < 0) return false; bool above = handles[n].y > floorY - 1f;
            // 板正要压到或顶到人的那一层，人站在板位上就不动；梯口有人也不动
            if (up != above && Mathf.Abs(transform.InverseTransformPoint(feet).z) < .45f || hole.Has(p, -.2f, 3.5f, 1f)) { Debug.Log("[雾村] 你站在闸板底下，退开两步再拉绳"); return true; }
            up = !up; return true;
        }
    }
}
