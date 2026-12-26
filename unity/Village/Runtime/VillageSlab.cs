using UnityEngine;

namespace WuCun
{
    /// 过街楼的闸板，一块板管两层：升起来隔断楼面、街面通；落下去楼面通、街面封死。
    /// 挂在板槽位置的空物体上，本地 z 是巷子方向；board 是真正上下动的那块板。
    public class VillageSlab : MonoBehaviour
    {
        public Transform board; public float upY, downY, floorY; public bool up = true; public float riseSpeed = 1.1f, dropSpeed = 2.6f;
        float height; Vector3 home; bool ready;

        void Awake() { Init(); }
        void Init() { if (ready || board == null) return; ready = true; home = board.position; height = up ? upY : downY; }

        void Update()
        {
            Init(); if (board == null) return;
            float goal = up ? upY : downY; height = Mathf.MoveTowards(height, goal, (goal > height ? riseSpeed : dropSpeed) * Time.deltaTime);
            board.position = home + transform.up * (height - upY);
        }

        /// 站在这里、朝着这边按 E 归不归闸板管。返回 true 就不要再去试别的门。
        public bool Use(Vector3 feet, Vector3 look)
        {
            var p = transform.InverseTransformPoint(feet); float y = p.y; bool above = Mathf.Abs(y - floorY) < .6f;
            if (!above && Mathf.Abs(y - downY) > .7f || Mathf.Abs(p.x) > 1.7f || Mathf.Abs(p.z) > 1.6f) return false;
            look = transform.InverseTransformDirection(look); if (look.z * (p.z >= 0f ? 1f : -1f) > -.45f) return false;
            // 板正要压到或顶到人的那一层，人站在板位上就不动
            if (up != above && Mathf.Abs(p.z) < .55f) { Debug.Log("[雾村] 站在板下，闸板不动"); return true; }
            up = !up; return true;
        }
    }
}
