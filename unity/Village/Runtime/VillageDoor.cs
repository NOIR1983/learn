using UnityEngine;

namespace WuCun
{
    /// 单向捷径门：只能从 inner 指向的一侧打开，打开后两边都能走。
    public class VillageDoor : MonoBehaviour
    {
        public Vector3 inner = Vector3.forward; public Transform hinge; public float openAngle = -100f; public bool open;
        public bool CanOpen(Vector3 from) { return Vector3.Dot(from - transform.position, transform.TransformDirection(inner)) > 0f; }
        void Update() { if (hinge != null) hinge.localRotation = Quaternion.RotateTowards(hinge.localRotation, Quaternion.Euler(0f, open ? openAngle : 0f, 0f), 160f * Time.deltaTime); }
    }
}
