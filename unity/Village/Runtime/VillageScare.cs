using System;
using UnityEngine;
using UnityEngine.Events;

namespace WuCun
{
    /// 五处惊吓的触发：什么时候响、每局响哪几处。东西怎么动、留下什么痕迹，挂在各处的 onFire 上自己做，参照网页原型 village/scare.js。
    public class VillageScare : MonoBehaviour
    {
        /// arm：要先在这么远之外待过再走近；dwell：看着 face 站够多久；needs：0 不限，1 开过顶门，2 上过戏台，3 到过社坛；door：这扇门一开就响；delay：响声比动作晚多少秒
        [Serializable] public class Spot { public string id, name; public Vector3 at, face; public float radius, arm, dwell, delay; public int needs; public VillageDoor door; public AudioSource sound; public UnityEvent onFire = new UnityEvent(); [NonSerialized] public bool fired, armed, wasOpen; [NonSerialized] public float held; }
        public Transform player; public Camera eye; public VillageStory story; public Spot[] spots = new Spot[0];
        [Tooltip("每局换一批，写的是 id")] public string[] sets = new string[0];
        static int run; string now = "";

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)] static void Fresh() { run = 0; }
        void Start() { if (sets.Length > 0) now = sets[run++ % sets.Length]; foreach (var s in spots) s.wasOpen = s.door != null && s.door.open; }

        void Update()
        {
            if (player == null || eye == null) return; var p = transform.InverseTransformPoint(player.position);
            foreach (var s in spots)
            {
                if (s.fired || !now.Contains(s.id)) continue; if (story != null && (s.needs == 1 && !story.topOpened || s.needs == 2 && !story.staged || s.needs == 3 && !story.shrined)) continue;
                var d = p - s.at; float h = Mathf.Abs(d.y); d.y = 0f; float r = d.magnitude;
                if (s.door != null) { bool open = s.door.open; if (open && !s.wasOpen && r < s.radius) Fire(s); s.wasOpen = open; continue; }
                if (h > 1.4f) { s.armed = false; s.held = 0f; continue; } if (s.arm <= 0f || r > s.arm && r < s.arm + 3f) s.armed = true;
                var f = transform.InverseTransformDirection(eye.transform.forward); f.y = 0f; var to = s.face - p; to.y = 0f; bool look = s.id == "e" || Vector3.Dot(f.normalized, to.normalized) > (s.dwell > 0f ? .8f : .3f);
                s.held = s.armed && r < s.radius && look ? s.held + Time.deltaTime : 0f; if (s.held > s.dwell) Fire(s);
            }
        }

        void Fire(Spot s) { s.fired = true; s.onFire.Invoke(); if (s.sound != null && s.sound.clip != null) s.sound.PlayDelayed(s.delay); }
    }
}
