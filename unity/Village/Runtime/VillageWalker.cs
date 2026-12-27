using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace WuCun
{
    /// 只用于走场验收的第一人称控制器，正式角色另做。WASD、鼠标、Shift 快走、C 蹲下，E 开门、下井、升降闸板。
    [RequireComponent(typeof(CharacterController))]
    public class VillageWalker : MonoBehaviour
    {
        public Camera eye; public float walk = 1.65f, run = 3.3f, look = .12f;
        CharacterController body; float pitch, fall;

        void Awake() { body = GetComponent<CharacterController>(); Cursor.lockState = CursorLockMode.Locked; }

        void Update()
        {
            Vector2 mv = Vector2.zero, ms = Vector2.zero; bool fast = false, low = false, use = false;
#if ENABLE_INPUT_SYSTEM
            var k = Keyboard.current; var m = Mouse.current;
            if (k != null)
            {
                mv.x = (k.dKey.isPressed ? 1 : 0) - (k.aKey.isPressed ? 1 : 0); mv.y = (k.wKey.isPressed ? 1 : 0) - (k.sKey.isPressed ? 1 : 0);
                fast = k.leftShiftKey.isPressed; low = k.cKey.isPressed; use = k.eKey.wasPressedThisFrame;
            }
            if (m != null) ms = m.delta.ReadValue();
#else
            mv = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
            ms = new Vector2(Input.GetAxis("Mouse X"), Input.GetAxis("Mouse Y")) * 10f;
            fast = Input.GetKey(KeyCode.LeftShift); low = Input.GetKey(KeyCode.C); use = Input.GetKeyDown(KeyCode.E);
#endif
            if (use && Use()) return;
            transform.Rotate(0f, ms.x * look, 0f);
            pitch = Mathf.Clamp(pitch - ms.y * look, -80f, 80f);
            float h = low ? 1.05f : 1.7f; body.height = Mathf.MoveTowards(body.height, h, Time.deltaTime * 4f); body.center = Vector3.up * body.height * .5f;
            if (eye != null) { eye.transform.localRotation = Quaternion.Euler(pitch, 0f, 0f); eye.transform.localPosition = Vector3.up * (body.height - .1f); }
            fall = body.isGrounded ? -2f : fall - 9.8f * Time.deltaTime;
            var v = Vector3.ClampMagnitude(transform.right * mv.x + transform.forward * mv.y, 1f) * (fast ? run : walk) * (low ? .55f : 1f);
            body.Move((v + Vector3.up * fall) * Time.deltaTime);
        }

        bool Use()
        {
            var p = transform.position; foreach (var s in Object.FindObjectsOfType<VillageStory>()) if (s.Board()) return false;
            foreach (var s in Object.FindObjectsOfType<VillageSlab>()) if (s.Use(p, transform.forward)) return false;
            foreach (var l in Object.FindObjectsOfType<VillageLink>())
            {
                Vector3 a = l.transform.TransformPoint(l.a), b = l.transform.TransformPoint(l.b);
                bool na = Vector3.Distance(p, a) < 1.3f, nb = !l.oneway && Vector3.Distance(p, b) < 1.3f; if (!na && !nb || !Reach(na ? a : b, .1f)) continue;
                body.enabled = false; transform.position = (na ? b : a) + Vector3.up * .1f; body.enabled = true; fall = 0f; return true;
            }
            foreach (var d in Object.FindObjectsOfType<VillageDoor>())
            {
                if (d.open || Vector3.Distance(p, d.transform.position) > 1.8f || !Reach(d.transform.position, .4f)) continue;
                if (d.CanOpen(p)) d.open = true; else Debug.Log("[雾村] 从里面闩着：" + d.name);
                return false;
            }
            return false;
        }

        /// 朝着它、中间没隔墙才算够得着。最后 70 厘米留给门板自己
        bool Reach(Vector3 t, float facing)
        {
            var d = t - transform.position; d.y = 0f; if (d.magnitude < .35f) return true; if (Vector3.Dot(transform.forward, d.normalized) < facing) return false;
            var from = transform.position + Vector3.up * 1.2f; var to = new Vector3(t.x, from.y, t.z); RaycastHit hit;
            return !Physics.Linecast(from, to, out hit) || Vector3.Distance(hit.point, to) < .7f;
        }
    }
}
