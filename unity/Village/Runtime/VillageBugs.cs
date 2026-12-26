using System;
using UnityEngine;

namespace WuCun
{
    /// 虫子：上山一路全村一只苍蝇也没有，松绳以后只有两处有。成团飞的用粒子加 Noise，停着的按落点摆，走近惊起几只再落回原处。
    /// 照网页原型 village/bugs.js 复现；粒子贴图、嗡声、蟋蟀声由本机补，没补也能跑。
    public class VillageBugs : MonoBehaviour
    {
        /// phase：climb 上山，after 松绳后而且那处没被看着才出来，always 一直在，lamp 绕着岔路口开局就亮的两盏绳灯
        [Serializable] public class Spot
        {
            public string id, name, kind, phase; public int count, flushMin, flushMax; public float size, far, trigger, everyMin, everyMax; public bool sound; public Vector3 center, box; public Vector3[] land = new Vector3[0], through = new Vector3[0];
            [NonSerialized] public bool on; [NonSerialized] public ParticleSystem ps; [NonSerialized] public ParticleSystem.Particle[] p; [NonSerialized] public Fly[] fly; [NonSerialized] public float cool, next;
        }
        /// 一只停着的虫：t 小于 d 时在空中，绕一圈回 home；gate 为真时从栅缝出去再回来
        public class Fly { public Vector3 home; public float t = 1f, d = 1f, up, r, a; public bool gate; }
        [Serializable] public class Cricket { public AudioSource source; public Vector3 stop; [NonSerialized] public bool off; }

        public Transform player; public Camera eye; public VillageStory story; public Spot[] spots = new Spot[0]; public Cricket[] crickets = new Cricket[0]; public Vector3 inward = Vector3.forward; public float near = .6f, fade = 8f;
        [Tooltip("粒子用的材质，黑色小虫图；空着就用默认粒子材质")] public Material material; [Tooltip("单只苍蝇的嗡声，循环；同时最多三只响")] public AudioClip buzz; [Tooltip("蚊子贴耳掠过，全局只响一次")] public AudioClip whine;
        readonly AudioSource[] voice = new AudioSource[3]; readonly Transform[] lamp = new Transform[2]; readonly GameObject[] lampOwner = new GameObject[2]; readonly float[] dark = new float[2], ground = new float[2]; bool bitten; System.Random rnd = new System.Random(20261021);

        float R(float a, float b) { return Mathf.Lerp(a, b, (float)rnd.NextDouble()); }
        static Color Tint(string k) { return k == "moth" ? new Color(.45f, .39f, .3f) : k == "dragonfly" ? new Color(.6f, .1f, .06f) : k == "fruit" ? new Color(.25f, .13f, .07f) : new Color(.02f, .022f, .02f); }

        void Start()
        {
            foreach (var s in spots)
            {
                if (s.kind == "mosquito") continue; var go = new GameObject("虫_" + s.name); go.transform.SetParent(transform, false); var ps = s.ps = go.AddComponent<ParticleSystem>(); ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
                var m = ps.main; m.playOnAwake = false; m.loop = false; m.simulationSpace = ParticleSystemSimulationSpace.Local; m.startLifetime = 1e6f; m.startSpeed = 0f; m.startSize = s.size; m.maxParticles = s.count; m.startColor = Tint(s.kind); var em = ps.emission; em.enabled = false; var sh = ps.shape; sh.enabled = false;
                var re = go.GetComponent<ParticleSystemRenderer>(); if (material != null) re.sharedMaterial = material; re.minParticleSize = 0f; bool cloud = s.land.Length == 0;
                if (cloud) { var n = ps.noise; n.enabled = true; n.strength = s.kind == "dragonfly" ? .5f : .12f; n.frequency = s.kind == "dragonfly" ? .3f : 1.6f; n.scrollSpeed = .8f; }
                s.p = new ParticleSystem.Particle[s.count]; s.fly = new Fly[s.phase == "lamp" || cloud ? 0 : s.count]; for (int i = 0; i < s.fly.Length; i++) s.fly[i] = new Fly { home = s.land[i % s.land.Length] }; s.next = R(3f, 5f); if (s.phase == "lamp") PickLamps(s); else if (Want(s)) Show(s, true);
            }
            for (int i = 0; i < voice.Length; i++) { var go = new GameObject("嗡_" + i); go.transform.SetParent(transform, false); var a = voice[i] = go.AddComponent<AudioSource>(); a.playOnAwake = false; a.loop = true; a.spatialBlend = 1f; a.minDistance = .7f; a.maxDistance = 7f; a.rolloffMode = AudioRolloffMode.Linear; a.clip = buzz; }
            foreach (var c in crickets) if (c.source != null && c.source.clip != null) c.source.Play();
        }

        bool Want(Spot s) { bool slack = story != null && story.Slack; return s.phase == "always" || (s.phase == "climb" ? !slack : s.phase == "after" && slack && story.IsDone("feast")); }

        void Show(Spot s, bool on)
        {
            s.on = on; s.ps.Clear(); if (!on) return; s.ps.Play();
            for (int i = 0; i < s.count; i++) { var e = new ParticleSystem.EmitParams { position = s.fly.Length > 0 ? s.fly[i].home : s.center + new Vector3(R(-.5f, .5f) * s.box.x, R(-.5f, .5f) * s.box.y, R(-.5f, .5f) * s.box.z), velocity = Vector3.zero }; s.ps.Emit(e, 1); }
            foreach (var f in s.fly) f.t = f.d;
        }

        /// 岔路口最近、开局亮着的两盏绳灯。红囍门那盏一直亮，却一只蛾都没有，所以只认 ST_lampUp
        void PickLamps(Spot s)
        {
            if (story == null) return;
            for (int k = 0; k < 2; k++)
            {
                float best = 1e9f; foreach (var i in story.items)
                {
                    if (i.target == null || !i.target.activeInHierarchy || !i.target.name.StartsWith("ST_lampUp") || i.target == lampOwner[0]) continue; var re = i.target.GetComponentInChildren<Renderer>(); if (re == null) continue;
                    var c = transform.InverseTransformPoint(re.bounds.center); float d = 1e9f; foreach (var j in s.land) d = Mathf.Min(d, Vector3.Distance(j, c)); if (k == 1 && lamp[0] != null && Vector3.Distance(lamp[0].localPosition, c) < 5f) continue; if (d >= best) continue;
                    best = d; lampOwner[k] = i.target; if (lamp[k] == null) { lamp[k] = new GameObject("蛾灯_" + k).transform; lamp[k].SetParent(transform, false); } lamp[k].localPosition = c; RaycastHit h; ground[k] = Physics.Raycast(re.bounds.center + Vector3.down * .3f, Vector3.down, out h, 8f) ? transform.InverseTransformPoint(h.point).y : c.y - 2.2f;
                }
            }
            if (lamp[0] != null) Show(s, true);
        }

        void Update()
        {
            if (player == null || eye == null) return; float dt = Time.deltaTime, now = Time.time; var p = transform.InverseTransformPoint(player.position); var e = transform.InverseTransformPoint(eye.transform.position); int v = 0;
            foreach (var s in spots)
            {
                if (s.kind == "mosquito") { if (!bitten && Want(s) && new Vector2(p.x - s.center.x, p.z - s.center.z).magnitude < 1.5f && Mathf.Abs(p.y + 1.6f - s.center.y) < 1.5f) { bitten = true; if (whine != null) AudioSource.PlayClipAtPoint(whine, eye.transform.position + eye.transform.right * .7f); } continue; }
                if (s.phase != "lamp") { bool w = Want(s); if (w != s.on && (story == null || story.Unseen(s.center))) Show(s, w); } if (!s.on) continue;
                if (s.trigger > 0f) Stir(s, p, dt); int n = s.ps.GetParticles(s.p);
                for (int i = 0; i < n; i++)
                {
                    if (s.phase == "lamp") s.p[i].position = Moth(i, now, dt);
                    else if (s.fly.Length > 0) { var f = s.fly[i]; if (f.t < f.d) { f.t += dt; s.p[i].position = Path(s, f, Mathf.Clamp01(f.t / f.d), i); if (s.sound && v < voice.Length && buzz != null) { var a = voice[v++]; a.transform.localPosition = s.p[i].position; a.pitch = 1f + .1f * Mathf.Sin(now * 5f + i); a.volume = .5f; if (!a.isPlaying) a.Play(); } } else s.p[i].position = f.home; }
                    // 贴脸 0.6 米内和远处都淡掉
                    float d = Vector3.Distance(s.p[i].position, e); s.p[i].startSize = s.size * Mathf.InverseLerp(near - .05f, near + .05f, d) * Mathf.InverseLerp(s.far, s.far - 1.2f, d);
                }
                s.ps.SetParticles(s.p, n);
            }
            for (; v < voice.Length; v++) if (voice[v] != null && voice[v].isPlaying) voice[v].Stop();
            // 蟋蟀：走过哪条线哪只停，停了就不再叫；松绳后全不叫
            foreach (var c in crickets) if (!c.off && (Vector3.Dot(p - c.stop, inward) > 0f || story != null && story.Slack)) { c.off = true; if (c.source != null) c.source.Stop(); }
        }

        void Stir(Spot s, Vector3 p, float dt)
        {
            s.cool -= dt; s.next -= dt; bool level = Mathf.Abs(p.y - s.center.y) < 1.4f; float best = 1e9f; foreach (var f in s.fly) best = Mathf.Min(best, new Vector2(f.home.x - p.x, f.home.z - p.z).magnitude);
            if (level && best < s.trigger && s.cool <= 0f) { int n = rnd.Next(s.flushMin, s.flushMax + 1); foreach (var f in Nearest(s, p)) { if (n-- <= 0) break; Take(f, R(1.7f, 3.1f), R(.45f, 1f), R(.25f, .6f), false); } s.cool = R(5f, 8f); }
            if (s.next > 0f) return; s.next = s.everyMax > 0f ? R(s.everyMin, s.everyMax) : R(3f, 6.5f); var one = s.fly[rnd.Next(s.fly.Length)]; if (one.t < one.d) return; if (s.through.Length > 1) Take(one, R(2.6f, 3.8f), 0f, 0f, true); else Take(one, R(.5f, .9f), R(.05f, .14f), R(.04f, .1f), false);
        }

        Fly[] Nearest(Spot s, Vector3 p) { var l = Array.FindAll(s.fly, f => f.t >= f.d); Array.Sort(l, (a, b) => (a.home - p).sqrMagnitude.CompareTo((b.home - p).sqrMagnitude)); return l; }
        void Take(Fly f, float d, float up, float r, bool gate) { f.t = 0f; f.d = d; f.up = up; f.r = r; f.a = R(0f, 6.28f); f.gate = gate; }

        static Vector3 Path(Spot s, Fly f, float k, int i)
        {
            if (f.gate) { float q = k < .5f ? k * 2f : 2f - k * 2f; var g = q < .5f ? Vector3.Lerp(f.home, s.through[0], q * 2f) : Vector3.Lerp(s.through[0], s.through[1], q * 2f - 1f); return g + new Vector3(Mathf.Sin(f.t * 7f + i), Mathf.Sin(f.t * 10f + i), Mathf.Sin(f.t * 13f + i)) * .06f * Mathf.Sin(q * Mathf.PI); }
            float a = f.a + k * Mathf.PI * 2f, e = Mathf.Sin(k * Mathf.PI); return f.home + new Vector3((Mathf.Cos(a) - Mathf.Cos(f.a)) * f.r + .05f * e * Mathf.Sin(f.t * 13f + i), f.up * e, (Mathf.Sin(a) - Mathf.Sin(f.a)) * f.r + .05f * e * Mathf.Cos(f.t * 11f));
        }

        /// 灯灭满五秒才算彻底灭，蛾落到灯下；闪灭之间照样绕
        Vector3 Moth(int i, float now, float dt)
        {
            int k = Mathf.Min(1, i / 2), j = i % 2; if (lamp[k] == null) return Vector3.down * 90f; if (j == 0) dark[k] = lampOwner[k] != null && lampOwner[k].activeInHierarchy ? (dark[k] > 5f ? dark[k] : 0f) : dark[k] + dt;
            var c = lamp[k].localPosition; float t = now * (1.7f + j * .5f) + k * 9f + j * 4f, bump = Mathf.Pow(Mathf.Max(0f, Mathf.Sin(t * .83f + j)), 14f), r = Mathf.Lerp(.23f + .1f * Mathf.Sin(t * .7f + j), .075f, bump), a = t * 2.1f + 1.3f * Mathf.Sin(t * 1.3f), d = Mathf.Clamp01((dark[k] - 5f) / 1.6f);
            return Vector3.Lerp(c + new Vector3(Mathf.Cos(a) * r, .05f + .16f * Mathf.Sin(t * 1.9f + j), Mathf.Sin(a) * r), new Vector3(c.x + (j == 1 ? .21f : -.13f), ground[k] + .012f, c.z + (j == 1 ? -.1f : .17f)), d);
        }
    }
}
