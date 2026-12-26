using UnityEngine;

namespace WuCun
{
    /// 捷径门：只能从 inner 指向的一侧打开，inner 为零就两侧都能开；打开后两边都能走。对开门有两个合页。
    public class VillageDoor : MonoBehaviour
    {
        public string id = ""; public Vector3 inner = Vector3.forward; public Transform hinge, hinge2; public float openAngle = 100f; [Tooltip("关着时虚掩的角度")] public float ajar = 0f; public bool open;
        public bool CanOpen(Vector3 from) { return inner.sqrMagnitude < .01f || Vector3.Dot(from - transform.position, transform.TransformDirection(inner)) > 0f; }
        void Update() { Turn(hinge, open ? openAngle : ajar); Turn(hinge2, open ? -openAngle : -ajar); }
        void Turn(Transform h, float a) { if (h != null) h.localRotation = Quaternion.RotateTowards(h.localRotation, Quaternion.Euler(0f, a, 0f), 160f * Time.deltaTime); }
    }
}
