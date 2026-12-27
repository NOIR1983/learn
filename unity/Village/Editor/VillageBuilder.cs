using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace WuCun.EditorTools
{
    /// 菜单“雾村”：搭灰盒、导出固定机位验收图。
    public static class VillageBuilder
    {
        const string Root = "Assets/Village";
        const string RootName = "雾中老村_灰盒";

        [MenuItem("雾村/1 搭建灰盒场景")]
        public static void Build()
        {
            var model = AssetDatabase.LoadAssetAtPath<GameObject>(Root + "/village_blockout.glb");
            if (model == null) { EditorUtility.DisplayDialog("雾村", "读不到 village_blockout.glb。请先在 Package Manager 里按名称安装 com.unity.cloud.gltfast，再右键该文件 Reimport。", "知道了"); return; }
            var old = GameObject.Find(RootName);
            if (old != null)
            {
                if (!EditorUtility.DisplayDialog("雾村", "场景里已有一份灰盒，重建会删掉它以及你挂在它下面的东西。", "重建", "取消")) return;
                Undo.DestroyObjectImmediate(old);
            }
            var L = Load(); var root = new GameObject(RootName); Undo.RegisterCreatedObjectUndo(root, "搭建灰盒");
            var geo = (GameObject)PrefabUtility.InstantiatePrefab(model); geo.name = "Geometry"; geo.transform.SetParent(root.transform, false);
            var ax = VillageAxes.From(root.transform);
            // 来路、群山和车在第二个模型里，坐标原点相同
            var landModel = AssetDatabase.LoadAssetAtPath<GameObject>(Root + "/village_land.glb");
            if (landModel != null) { var lg = (GameObject)PrefabUtility.InstantiatePrefab(landModel); lg.name = "Land"; lg.transform.SetParent(geo.transform, false); } else Debug.LogWarning("[雾村] 没有 village_land.glb，来路和山不会出现，开局会踩空");
            // 花草、藤、竹和墙上的纸在第三个模型里，节点都以 FO_ 开头
            var foModel = AssetDatabase.LoadAssetAtPath<GameObject>(Root + "/village_foliage.glb");
            if (foModel != null) { var fg = (GameObject)PrefabUtility.InstantiatePrefab(foModel); fg.name = "Foliage"; fg.transform.SetParent(geo.transform, false); } else Debug.LogWarning("[雾村] 没有 village_foliage.glb，花草、对联、囍字、标语不会出现");
            var cache = new Dictionary<string, Material>();
            var solid = new Dictionary<string, bool>(); foreach (var q in L.nodes) solid[q.name] = q.solid;
            var nodes = new Dictionary<string, Transform>(); foreach (var t in geo.GetComponentsInChildren<Transform>(true)) if (solid.ContainsKey(t.name) && !nodes.ContainsKey(t.name)) nodes[t.name] = t;
            foreach (var r in geo.GetComponentsInChildren<MeshRenderer>(true))
            {
                var go = r.gameObject; var mf = r.GetComponent<MeshFilter>(); if (mf == null) continue;
                string n = OwnerName(r.transform, geo.transform, solid);
                var ms = r.sharedMaterials; for (int i = 0; i < ms.Length; i++) if (ms[i] != null) ms[i] = Mat(ms[i], cache); r.sharedMaterials = ms;
                // 路面只用平滑碰撞面，台阶棱不参与碰撞
                if (n.StartsWith("COL_walk")) { r.enabled = false; go.AddComponent<MeshCollider>().sharedMesh = mf.sharedMesh; continue; }
                bool hard; if (solid.TryGetValue(n, out hard) && hard) go.AddComponent<MeshCollider>().sharedMesh = mf.sharedMesh;
                if (n.StartsWith("ST_") || n.StartsWith("FO_ST_")) continue;      // 会显隐或会动的物件不能做静态
                if (n.StartsWith("FO_")) { GameObjectUtility.SetStaticEditorFlags(go, StaticEditorFlags.BatchingStatic | StaticEditorFlags.OccludeeStatic); continue; }      // 透明片不进光照贴图，也不挡视线
                GameObjectUtility.SetStaticEditorFlags(go, StaticEditorFlags.ContributeGI | StaticEditorFlags.BatchingStatic | StaticEditorFlags.OccluderStatic | StaticEditorFlags.OccludeeStatic | StaticEditorFlags.ReflectionProbeStatic);
            }
            var lamps = Child(root, "Lights"); var cond = new List<VillageStory.Item>();       // 随剧情亮灭的灯
            foreach (var q in L.lights)
            {
                var go = Child(lamps, q.tv ? "电视" : "灯"); go.transform.localPosition = ax.To(q.x, q.y, q.z);
                var li = go.AddComponent<Light>(); li.type = LightType.Point; li.range = q.range; li.intensity = 1.2f; Color c; if (ColorUtility.TryParseHtmlString(q.color, out c)) li.color = c;
                if (!string.IsNullOrEmpty(q.lamp)) cond.Add(new VillageStory.Item { target = go, lamp = q.lamp });
                else if (q.groups != null && q.table != null && (q.groups.Length > 0 || q.table.Length > 0 && !q.table[0])) cond.Add(new VillageStory.Item { target = go, groups = q.groups, table = q.table });
            }
            var doors = Child(root, "Doors"); var byId = new Dictionary<string, VillageDoor>();
            foreach (var d in L.doors)
            {
                var go = Child(doors, "门_" + d.name); go.transform.localPosition = ax.To(d.x, d.y, d.z); go.transform.localRotation = Quaternion.LookRotation(ax.To(d.fx, 0, d.fz));
                // 右合页那扇朝闩着的一侧开，flip 的换左合页；对开门再加一扇左合页的，角度相反
                float w = d.width / Mathf.Max(1, d.leaves), s = d.side == 0f ? 1f : d.side, h = d.flip ? -1f : 1f; var vd = go.AddComponent<VillageDoor>(); vd.id = d.id; vd.inner = Vector3.forward * d.side; vd.openAngle = d.angle * s * h; vd.ajar = d.ajar * s * h;
                vd.hinge = Leaf(go, d.width * .5f * h, -w * h, d.height); if (d.leaves > 1) vd.hinge2 = Leaf(go, -d.width * .5f, w, d.height); byId[d.id] = vd;
            }
            // 每间能进的屋放一个空节点，朝门外，名字里写着房号；换家具、放灯和音源都从这里找
            if (L.interiors != null) { var ins = Child(root, "Interiors"); foreach (var r in L.interiors) { var go = Child(ins, "室内_" + r.id + "_" + r.name + (r.look ? "_只看" : "")); go.transform.localPosition = ax.To(r.x, r.y, r.z); go.transform.localRotation = Quaternion.LookRotation(ax.To(r.fx, 0f, r.fz)); } }
            foreach (var k in L.links) { var go = Child(doors, "通道_" + k.id); var vl = go.AddComponent<VillageLink>(); vl.a = ax.To(k.ax, k.ay, k.az); vl.b = ax.To(k.bx, k.by, k.bz); vl.oneway = k.oneway; }
            var player = Child(root, "Walker"); player.transform.localPosition = ax.To(L.spawn.x, L.spawn.y + .1f, L.spawn.z); player.transform.localRotation = Quaternion.LookRotation(ax.To(L.spawn.fx, 0, L.spawn.fz));
            var cc = player.AddComponent<CharacterController>(); cc.radius = .24f; cc.height = 1.7f; cc.center = Vector3.up * .85f; cc.stepOffset = .45f; cc.slopeLimit = 60f; cc.skinWidth = .02f;
            var eye = Child(player, "Eye"); eye.transform.localPosition = Vector3.up * 1.6f; var cam = eye.AddComponent<Camera>(); cam.nearClipPlane = .03f; cam.farClipPlane = 900f; cam.fieldOfView = 68f; cam.clearFlags = CameraClearFlags.SolidColor;
            player.AddComponent<VillageWalker>().eye = cam;
            var sl = BuildSlab(root, L.slab, ax, nodes); BuildStory(root, L.story, ax, nodes, byId, player.transform, cam, sl, cond);
            BuildScares(root, L.scares, ax, byId, player.transform, cam); BuildBugs(root, L.bugs, ax, player.transform, cam); var fogc = new Color(.40f, .43f, .42f); cam.backgroundColor = fogc;
            RenderSettings.fog = true; RenderSettings.fogMode = FogMode.ExponentialSquared; RenderSettings.fogColor = fogc; RenderSettings.fogDensity = .06f;
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight; RenderSettings.ambientSkyColor = new Color(.42f, .46f, .47f); RenderSettings.ambientEquatorColor = new Color(.24f, .26f, .25f); RenderSettings.ambientGroundColor = new Color(.10f, .10f, .09f);
            var fog = root.AddComponent<VillageFog>(); fog.player = player.transform; var zs = new List<VillageFog.Zone>();
            foreach (var z in L.fogZones) if (z.outer > 0f) zs.Add(new VillageFog.Zone { center = ax.To(z.x, z.y, z.z), inner = z.inner, outer = z.outer, scale = z.scale }); fog.zones = zs.ToArray();
            var views = Child(root, "Views"); foreach (var v in L.views) { var go = Child(views, v.id + "_" + v.name); go.transform.localPosition = ax.To(v.x, v.y, v.z); go.transform.localRotation = Quaternion.LookRotation(ax.To(v.dx, v.dy, v.dz)); }
            EditorSceneManager.MarkSceneDirty(root.scene); AssetDatabase.SaveAssets();
            Debug.Log("[雾村] 灰盒搭好：" + L.houses.Length + " 栋。按 Play 可以直接走。");
        }

        [MenuItem("雾村/2 导出验收截图")]
        public static void Capture()
        {
            var root = GameObject.Find(RootName); var views = root == null ? null : root.transform.Find("Views");
            if (views == null) { EditorUtility.DisplayDialog("雾村", "先执行“1 搭建灰盒场景”。", "好"); return; }
            string dir = EditorUtility.SaveFolderPanel("选仓库里的 reviews 目录", "", ""); if (string.IsNullOrEmpty(dir)) return;
            dir = Path.Combine(dir, System.DateTime.Now.ToString("yyyyMMdd_HHmm")); Directory.CreateDirectory(dir);
            var tmp = new GameObject("tmpcam"); var cam = tmp.AddComponent<Camera>(); cam.nearClipPlane = .03f; cam.farClipPlane = 900f; cam.fieldOfView = 68f; cam.clearFlags = CameraClearFlags.SolidColor; cam.backgroundColor = RenderSettings.fogColor;
            var fog = root.GetComponent<VillageFog>(); float keep = RenderSettings.fogDensity; var rt = new RenderTexture(1600, 900, 24, RenderTextureFormat.ARGB32, RenderTextureReadWrite.sRGB); var tex = new Texture2D(1600, 900, TextureFormat.RGB24, false);
            try
            {
                foreach (Transform v in views)
                {
                    tmp.transform.SetPositionAndRotation(v.position, v.rotation); if (fog != null) RenderSettings.fogDensity = DensityAt(fog, v.position);
                    cam.targetTexture = rt; cam.Render(); RenderTexture.active = rt; tex.ReadPixels(new Rect(0, 0, 1600, 900), 0, 0); tex.Apply(); File.WriteAllBytes(Path.Combine(dir, v.name + ".jpg"), tex.EncodeToJPG(85));
                }
            }
            finally { RenderTexture.active = null; cam.targetTexture = null; RenderSettings.fogDensity = keep; Object.DestroyImmediate(tmp); Object.DestroyImmediate(rt); Object.DestroyImmediate(tex); }
            Debug.Log("[雾村] 截图已写到 " + dir + "，提交后就能评审。");
        }

        static Transform Leaf(GameObject door, float hingeX, float width, float height)
        {
            var hinge = Child(door, "Hinge"); hinge.transform.localPosition = Vector3.right * hingeX;
            var leaf = GameObject.CreatePrimitive(PrimitiveType.Cube); leaf.name = "Leaf"; leaf.transform.SetParent(hinge.transform, false); leaf.transform.localPosition = new Vector3(width * .5f, height * .5f, 0f); leaf.transform.localScale = new Vector3(Mathf.Abs(width) - .01f, height, .06f);
            var dm = AssetDatabase.LoadAssetAtPath<Material>(Root + "/Materials/M_wood.mat"); if (dm != null) leaf.GetComponent<MeshRenderer>().sharedMaterial = dm; return hinge.transform;
        }

        static VillageSlab BuildSlab(GameObject root, VillageLayout.Slab q, VillageAxes ax, Dictionary<string, Transform> nodes)
        {
            Transform board; if (q == null || string.IsNullOrEmpty(q.node)) return null; if (!nodes.TryGetValue(q.node, out board)) { Debug.LogWarning("[雾村] 模型里没有闸板 " + q.node); return null; }
            var go = Child(root, "闸板"); go.transform.localPosition = ax.To(q.x, 0f, q.z); go.transform.localRotation = Quaternion.LookRotation(ax.To(q.fx, 0f, q.fz));
            var s = go.AddComponent<VillageSlab>(); s.board = board; s.upY = q.up; s.downY = q.down; s.floorY = q.floor; s.up = q.startUp;
            var rb = board.gameObject.AddComponent<Rigidbody>(); rb.isKinematic = true; rb.useGravity = false;
            if (q.handles != null) { s.handles = new Vector3[q.handles.Length]; for (int i = 0; i < q.handles.Length; i++) s.handles[i] = ax.To(q.handles[i].x, q.handles[i].y, q.handles[i].z); }
            s.hole = ToArea(q.hole, ax); var k = q.ladder; if (k == null) return s; Transform t; if (nodes.TryGetValue(k.top, out t)) s.ladderTop = t; if (nodes.TryGetValue(k.low, out t)) s.ladderLow = t; if (s.ladderTop == null || s.ladderLow == null) Debug.LogWarning("[雾村] 模型里没有吊梯");
            if (nodes.TryGetValue(k.walk, out t)) { s.ladderWalk = t.GetComponentInChildren<Collider>(true); if (s.ladderWalk != null) s.ladderWalk.enabled = !q.startUp; } if (nodes.TryGetValue(k.hatch, out t)) { s.hatchWalk = t.GetComponentInChildren<Collider>(true); if (s.hatchWalk != null) s.hatchWalk.enabled = q.startUp; }
            s.ladderDir = ax.To(k.dx, 0f, k.dz); s.ladderAngle = k.angle; s.ladderSlide = k.slide; return s;
        }

        static void BuildStory(GameObject root, VillageLayout.Story q, VillageAxes ax, Dictionary<string, Transform> nodes, Dictionary<string, VillageDoor> doors, Transform player, Camera cam, VillageSlab slab, List<VillageStory.Item> it)
        {
            if (q == null || q.items == null || q.groups == null) return; var st = root.AddComponent<VillageStory>(); st.player = player; st.eye = cam; VillageDoor d; if (doors.TryGetValue(q.topDoor, out d)) st.topDoor = d;
            if (doors.TryGetValue(q.shutDoor, out d)) st.shutDoor = d; st.slab = slab; st.stage = ToArea(q.stage, ax); st.shrine = ToArea(q.shrine, ax); st.shut = ToArea(q.shut, ax); st.leave = ToArea(q.leave, ax); if (q.turnAt > 0f) st.turnAt = q.turnAt; if (q.turnBack != null) st.turnBack = System.Array.ConvertAll(q.turnBack, t => ax.To(t.x, t.y, t.z)); if (q.village != null) st.village = ax.To(q.village.x, q.village.y, q.village.z); if (q.watch > 0f) st.watch = q.watch; st.idle = q.idle;
            if (q.lampPlan != null && q.lampPlan.lamps != null)
            {
                var lp = q.lampPlan; st.lampEnd = lp.end; st.lampQuiet = lp.quiet; st.lampNear = lp.near; st.black = lp.black; st.recover = lp.recover;
                st.lamps = System.Array.ConvertAll(lp.lamps, l => new VillageStory.Lamp { id = l.id, name = l.name, at = ax.To(l.x, l.y, l.z), house = l.house, on = l.on, off = l.off ?? new float[0], flick = l.flick ?? new float[0] });
                var g0 = Child(cam.gameObject, "随身微光"); var tl = g0.AddComponent<Light>(); tl.type = LightType.Point; tl.range = lp.torch; tl.color = new Color(.62f, .7f, .72f); tl.intensity = .25f; tl.shadows = LightShadows.None; tl.enabled = false; st.torch = tl;
            }
            var rs = new List<VillageStory.Room>(); if (q.rooms != null) foreach (var r in q.rooms) { var l = new List<VillageStory.Area>(); foreach (var a in r.areas) l.Add(ToArea(a, ax)); rs.Add(new VillageStory.Room { name = r.name, areas = l.ToArray() }); } st.rooms = rs.ToArray();
            var gs = new List<VillageStory.Group>();
            foreach (var g in q.groups)
            {
                var h = new List<Vector3>(); if (g.hidden != null) foreach (var p in g.hidden) h.Add(ax.To(p.x, p.y, p.z));
                VillageDoor o = null; if (!string.IsNullOrEmpty(g.opensDoor)) doors.TryGetValue(g.opensDoor, out o); gs.Add(new VillageStory.Group { id = g.id, needs = g.needs ?? new string[0], room = g.room, behind = g.behind, flag = g.flag, hidden = h.ToArray(), opensDoor = o });
            }
            foreach (var i in q.items) { Transform t; if (nodes.TryGetValue(i.node, out t)) it.Add(new VillageStory.Item { target = t.gameObject, groups = i.groups ?? new string[0], table = i.table ?? new bool[0], lamp = i.lamp }); else Debug.LogWarning("[雾村] 模型里没有状态物件 " + i.node); }
            // 墙眼里透的光：灰盒贴图没有深浅，补一盏小灯，跟着墙眼那组一起亮
            if (q.eyeLight != null && q.eyeLight.range > 0f) { var go = Child(root, "墙眼的光"); go.transform.localPosition = ax.To(q.eyeLight.x, q.eyeLight.y, q.eyeLight.z); var li = go.AddComponent<Light>(); li.type = LightType.Point; li.range = q.eyeLight.range; li.intensity = .6f; Color c; if (ColorUtility.TryParseHtmlString(q.eyeLight.color, out c)) li.color = c; it.Add(new VillageStory.Item { target = go, groups = q.eyeLight.groups, table = q.eyeLight.table }); }
            st.groups = gs.ToArray(); st.items = it.ToArray(); st.Apply();
        }

        static void BuildScares(GameObject root, VillageLayout.Scares q, VillageAxes ax, Dictionary<string, VillageDoor> doors, Transform player, Camera cam)
        {
            if (q == null || q.spots == null) return; var go = Child(root, "惊吓"); var sc = go.AddComponent<VillageScare>(); sc.player = player; sc.eye = cam; sc.story = root.GetComponent<VillageStory>(); sc.sets = q.sets; var l = new List<VillageScare.Spot>();
            foreach (var s in q.spots)
            {
                var src = Child(go, s.id + "_" + s.name); src.transform.localPosition = ax.To(s.source.x, s.source.y, s.source.z); var au = src.AddComponent<AudioSource>(); au.playOnAwake = false; au.spatialBlend = 1f; au.minDistance = 3f;
                VillageDoor d = null; if (!string.IsNullOrEmpty(s.door)) doors.TryGetValue(s.door, out d);
                l.Add(new VillageScare.Spot { id = s.id, name = s.name, at = ax.To(s.at.x, s.at.y, s.at.z), face = ax.To(s.face.x, s.face.y, s.face.z), radius = s.radius, arm = s.arm, dwell = s.dwell, delay = s.delay, needs = s.needs, door = d, sound = au });
            }
            sc.spots = l.ToArray();
        }

        static void BuildBugs(GameObject root, VillageLayout.Bugs q, VillageAxes ax, Transform player, Camera cam)
        {
            if (q == null || q.spots == null) return; var go = Child(root, "虫子"); var vb = go.AddComponent<VillageBugs>(); vb.player = player; vb.eye = cam; vb.story = root.GetComponent<VillageStory>(); vb.near = q.near; vb.fade = q.fade; var l = new List<VillageBugs.Spot>();
            System.Func<VillageLayout.Pt, Vector3> to = p => ax.To(p.x, p.y, p.z); System.Func<VillageLayout.Pt[], Vector3[]> all = a => { if (a == null) return new Vector3[0]; var r = new Vector3[a.Length]; for (int i = 0; i < r.Length; i++) r[i] = to(a[i]); return r; };
            foreach (var s in q.spots) l.Add(new VillageBugs.Spot { id = s.id, name = s.name, kind = s.kind, phase = s.phase, count = s.count, flushMin = s.flushMin, flushMax = s.flushMax, size = s.size, far = s.far, trigger = s.trigger, everyMin = s.everyMin, everyMax = s.everyMax, sound = s.sound, center = to(s.center), box = new Vector3(s.box.x, s.box.y, s.box.z), land = all(s.land), through = all(s.through) });
            vb.spots = l.ToArray(); var cs = new List<VillageBugs.Cricket>();
            if (q.crickets != null) foreach (var c in q.crickets) { var o = Child(go, "蟋蟀_" + cs.Count); o.transform.localPosition = to(c.at); var au = o.AddComponent<AudioSource>(); au.playOnAwake = false; au.loop = true; au.spatialBlend = 1f; au.minDistance = 9f; cs.Add(new VillageBugs.Cricket { source = au, stop = ax.To(0f, 0f, c.stopZ) }); }
            vb.crickets = cs.ToArray(); vb.inward = ax.To(0f, 0f, -1f);
            // 臭渍只放空节点，尺寸在缩放里，贴花由本机做
            if (q.stains != null) foreach (var s in q.stains) { var o = Child(go, "臭渍_" + s.spot); o.transform.localPosition = to(s.center); o.transform.localScale = new Vector3(s.size.x, Mathf.Max(.02f, s.size.y), s.size.z); }
        }

        static VillageStory.Area ToArea(VillageLayout.Area q, VillageAxes ax) { if (q == null) return new VillageStory.Area(); return new VillageStory.Area { center = ax.To(q.x, 0f, q.z), side = ax.To(q.fz, 0f, -q.fx) * (q.width * .5f), fwd = ax.To(q.fx, 0f, q.fz) * (q.depth * .5f), y0 = q.y0, y1 = q.y1 }; }
        static float DensityAt(VillageFog f, Vector3 p) { float k = 1f; foreach (var z in f.zones) { var d = p - z.center; d.y = 0f; k = Mathf.Min(k, Mathf.Lerp(z.scale, 1f, Mathf.SmoothStep(0f, 1f, Mathf.InverseLerp(z.inner, z.outer, d.magnitude)))); } return f.baseDensity * k; }
        static VillageLayout Load() { return JsonUtility.FromJson<VillageLayout>(File.ReadAllText(Root + "/layout.json")); }
        static GameObject Child(GameObject p, string n) { var g = new GameObject(n); g.transform.SetParent(p.transform, false); return g; }
        // 多材质部件可能被导入器拆成子物体，往上找到直属 Geometry 场景节点的那一层
        static string OwnerName(Transform t, Transform top, Dictionary<string, bool> known) { for (; t != null && t != top; t = t.parent) if (known.ContainsKey(t.name)) return t.name; return ""; }

        // 同名材质只建一次。之后直接改 Materials/M_xxx.mat，重建灰盒不会覆盖
        static Material Mat(Material src, Dictionary<string, Material> cache)
        {
            string n = src.name.Replace(" (Instance)", ""); Material m; if (cache.TryGetValue(n, out m)) return m;
            string dir = Root + "/Materials", path = dir + "/" + n + ".mat"; if (!AssetDatabase.IsValidFolder(dir)) AssetDatabase.CreateFolder(Root, "Materials");
            m = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (m == null)
            {
                var sh = VillageMaterials.Lit(); if (sh == null) sh = Shader.Find("Standard"); m = new Material(sh) { name = n };
                Color c = src.HasProperty("baseColorFactor") ? src.GetColor("baseColorFactor") : src.HasProperty("_BaseColor") ? src.GetColor("_BaseColor") : Color.gray;
                if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", c); if (m.HasProperty("_Color")) m.SetColor("_Color", c); if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", n == "M_water" ? .9f : n == "M_pave" || n == "M_cobble" ? .35f : .12f);
                if (n == "M_lit" || n == "M_tv") { m.EnableKeyword("_EMISSION"); m.SetColor("_EmissionColor", c * 2f); }
                if (n == "M_cloth" && m.HasProperty("_Cull")) m.SetFloat("_Cull", 0f);
                AssetDatabase.CreateAsset(m, path);
            }
            VillageMaterials.Upgrade(m); VillageMaterials.ApplyCard(m); VillageMaterials.Apply(m, VillageMaterials.Find(n), false);      // 有贴图的挂上贴图；挂过的不动
            cache[n] = m; return m;
        }
    }
}
