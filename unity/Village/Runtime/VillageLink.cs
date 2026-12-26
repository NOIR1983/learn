using UnityEngine;

namespace WuCun
{
    /// 井这类上下通道：在 a、b 两点之间传送，正式版换成攀爬动画。oneway 只能从 a 到 b，比如过街楼的活板。
    public class VillageLink : MonoBehaviour { public Vector3 a, b; public bool oneway; }
}
