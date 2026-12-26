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
            var cache = new Dictionary<string, Material>();
            var nodes = new Dictionary<string, Transform>(); foreach (var t in geo.GetComponentsInChildren<Transform>(true)) if ((t.name.StartsWith("ST_") || t.name.StartsWith("GATE_")) && !nodes.ContainsKey(t.name)) nodes[t.name] = t;
            foreach (var r in geo.GetComponentsInChildren<MeshRenderer>(true))
            {
                var go = r.gameObject; var mf = r.GetComponent<MeshFilter>(); if (mf == null) continue;
                string n = OwnerName(r.transform, geo.transform);
                var ms = r.sharedMaterials; for (int i = 0; i < ms.Length; i++) if (ms[i] != null) ms[i] = Mat(ms[i], cache); r.sharedMaterials = ms;
                // 路面只用平滑碰撞面，台阶棱不参与碰撞
                if (n.StartsWith("COL_walk")) { r.enabled = false; go.AddComponent<MeshCollider>().sharedMesh = mf.sharedMesh; continue; }
                if (n.StartsWith("H") || n.StartsWith("CX_") || n == "UNDER" || n == "PASS" || n == "WALL" || n == "PROP" || n.StartsWith("GATE_") || Solid(n)) go.AddComponent<MeshCollider>().sharedMesh = mf.sharedMesh;
                if (n.StartsWith("ST_")) continue;      // 会显隐或会动的物件不能做静态
                GameObjectUtility.SetStaticEditorFlags(go, StaticEditorFlags.ContributeGI | StaticEditorFlags.BatchingStatic | StaticEditorFlags.OccluderStatic | StaticEditorFlags.OccludeeStatic | StaticEditorFlags.ReflectionProbeStatic);
            }
            var lamps = Child(root, "Lights");
            foreach (var q in L.lights)
            {
                var go = Child(lamps, q.tv ? "电视" : "灯"); go.transform.localPosition = ax.To(q.x, q.y, q.z);
                var li = go.AddComponent<Light>(); li.type = LightType.Point; li.range = q.range; li.intensity = 1.2f; Color c; if (ColorUtility.TryParseHtmlString(q.color, out c)) li.color = c;
            }
            var doors = Child(root, "Doors"); var byId = new Dictionary<string, VillageDoor>();
            foreach (var d in L.doors)
            {
                var go = Child(doors, "门_" + d.name); go.transform.localPosition = ax.To(d.x, d.y, d.z); go.transform.localRotation = Quaternion.LookRotation(ax.To(d.fx, 0, d.fz));
                // 右合页那扇朝闩着的一侧开；对开门再加一扇左合页的，角度相反
                float w = d.width / Mathf.Max(1, d.leaves), s = d.side == 0f ? 1f : d.side; var vd = go.AddComponent<VillageDoor>(); vd.id = d.id; vd.inner = Vector3.forward * d.side; vd.openAngle = d.angle * s;
                vd.hinge = Leaf(go, d.width * .5f, -w, d.height); if (d.leaves > 1) vd.hinge2 = Leaf(go, -d.width * .5f, w, d.height); byId[d.id] = vd;
            }
            foreach (var k in L.links) { var go = Child(doors, "通道_" + k.id); var vl = go.AddComponent<VillageLink>(); vl.a = ax.To(k.ax, k.ay, k.az); vl.b = ax.To(k.bx, k.by, k.bz); vl.oneway = k.oneway; }
            var player = Child(root, "Walker"); player.transform.localPosition = ax.To(L.spawn.x, L.spawn.y + .1f, L.spawn.z); player.transform.localRotation = Quaternion.LookRotation(ax.To(0, 0, -1));
            var cc = player.AddComponent<CharacterController>(); cc.radius = .24f; cc.height = 1.7f; cc.center = Vector3.up * .85f; cc.stepOffset = .45f; cc.slopeLimit = 60f; cc.skinWidth = .02f;
            var eye = Child(player, "Eye"); eye.transform.localPosition = Vector3.up * 1.6f; var cam = eye.AddComponent<Camera>(); cam.nearClipPlane = .06f; cam.farClipPlane = 200f; cam.fieldOfView = 68f; cam.clearFlags = CameraClearFlags.SolidColor;
            player.AddComponent<VillageWalker>().eye = cam;
            BuildSlab(root, L.slab, ax, nodes); BuildStory(root, L.story, ax, nodes, byId, player.transform, cam);
            var fogc = new Color(.40f, .43f, .42f); cam.backgroundColor = fogc;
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
            var tmp = new GameObject("tmpcam"); var cam = tmp.AddComponent<Camera>(); cam.nearClipPlane = .06f; cam.farClipPlane = 200f; cam.fieldOfView = 68f; cam.clearFlags = CameraClearFlags.SolidColor; cam.backgroundColor = RenderSettings.fogColor;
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

        // 挡人的状态物件加碰撞；拖痕、踏板、墙眼里的光不加
        static bool Solid(string n) { return n == "ST_SLAB" || n == "ST_cofA" || n == "ST_cofB" || n == "ST_panels" || n == "ST_bench"; }

        static Transform Leaf(GameObject door, float hingeX, float width, float height)
        {
            var hinge = Child(door, "Hinge"); hinge.transform.localPosition = Vector3.right * hingeX;
            var leaf = GameObject.CreatePrimitive(PrimitiveType.Cube); leaf.name = "Leaf"; leaf.transform.SetParent(hinge.transform, false); leaf.transform.localPosition = new Vector3(width * .5f, height * .5f, 0f); leaf.transform.localScale = new Vector3(Mathf.Abs(width) - .01f, height, .06f);
            var dm = AssetDatabase.LoadAssetAtPath<Material>(Root + "/Materials/M_wood.mat"); if (dm != null) leaf.GetComponent<MeshRenderer>().sharedMaterial = dm; return hinge.transform;
        }

        static void BuildSlab(GameObject root, VillageLayout.Slab q, VillageAxes ax, Dictionary<string, Transform> nodes)
        {
            Transform board; if (q == null || string.IsNullOrEmpty(q.node)) return; if (!nodes.TryGetValue(q.node, out board)) { Debug.LogWarning("[雾村] 模型里没有闸板 " + q.node); return; }
            var go = Child(root, "闸板"); go.transform.localPosition = ax.To(q.x, 0f, q.z); go.transform.localRotation = Quaternion.LookRotation(ax.To(q.fx, 0f, q.fz));
            var s = go.AddComponent<VillageSlab>(); s.board = board; s.upY = q.up; s.downY = q.down; s.floorY = q.floor; s.up = q.startUp;
            var rb = board.gameObject.AddComponent<Rigidbody>(); rb.isKinematic = true; rb.useGravity = false;
        }

        static void BuildStory(GameObject root, VillageLayout.Story q, VillageAxes ax, Dictionary<string, Transform> nodes, Dictionary<string, VillageDoor> doors, Transform player, Camera cam)
        {
            if (q == null || q.items == null || q.groups == null) return; var st = root.AddComponent<VillageStory>(); st.player = player; st.eye = cam; VillageDoor d; if (doors.TryGetValue(q.topDoor, out d)) st.topDoor = d;
            st.stage = ax.To(q.stage.x, q.stage.y, q.stage.z); st.stageHalfWidth = ax.To(q.stage.width * .5f, 0f, 0f); st.stageHalfDepth = ax.To(0f, 0f, q.stage.depth * .5f);
            var gs = new List<VillageStory.Group>();
            foreach (var g in q.groups)
            {
                var h = new List<Vector3>(); if (g.hidden != null) foreach (var p in g.hidden) h.Add(ax.To(p.x, p.y, p.z));
                VillageDoor o = null; if (!string.IsNullOrEmpty(g.opensDoor)) doors.TryGetValue(g.opensDoor, out o); gs.Add(new VillageStory.Group { id = g.id, needs = g.needs, flag = g.flag, hidden = h.ToArray(), opensDoor = o });
            }
            var it = new List<VillageStory.Item>();
            foreach (var i in q.items) { Transform t; if (nodes.TryGetValue(i.node, out t)) it.Add(new VillageStory.Item { target = t.gameObject, group = i.group, after = i.after }); else Debug.LogWarning("[雾村] 模型里没有状态物件 " + i.node); }
            // 墙眼里透的光：灰盒贴图没有深浅，补一盏小灯，跟着墙眼那组一起亮
            if (q.eyeLight != null && q.eyeLight.range > 0f) { var go = Child(root, "墙眼的光"); go.transform.localPosition = ax.To(q.eyeLight.x, q.eyeLight.y, q.eyeLight.z); var li = go.AddComponent<Light>(); li.type = LightType.Point; li.range = q.eyeLight.range; li.intensity = .6f; Color c; if (ColorUtility.TryParseHtmlString(q.eyeLight.color, out c)) li.color = c; it.Add(new VillageStory.Item { target = go, group = "eye", after = true }); }
            st.groups = gs.ToArray(); st.items = it.ToArray(); st.Apply();
        }

        static float DensityAt(VillageFog f, Vector3 p) { float k = 1f; foreach (var z in f.zones) { var d = p - z.center; d.y = 0f; k = Mathf.Min(k, Mathf.Lerp(z.scale, 1f, Mathf.SmoothStep(0f, 1f, Mathf.InverseLerp(z.inner, z.outer, d.magnitude)))); } return f.baseDensity * k; }
        static VillageLayout Load() { return JsonUtility.FromJson<VillageLayout>(File.ReadAllText(Root + "/layout.json")); }
        static GameObject Child(GameObject p, string n) { var g = new GameObject(n); g.transform.SetParent(p.transform, false); return g; }
        // 多材质部件可能被导入器拆成子物体，往上找到直属 Geometry 场景节点的那一层
        static string OwnerName(Transform t, Transform top) { for (; t != null && t != top; t = t.parent) if (t.name.StartsWith("COL_") || t.name.StartsWith("OVER_") || t.name.StartsWith("CX_") || t.name.StartsWith("ST_") || t.name.StartsWith("GATE_") || t.name == "SLIDE" || t.name == "STORY" || t.name == "UNDER" || t.name == "PASS" || t.name == "WALL" || t.name == "PATH" || t.name == "TERRAIN" || t.name == "PROP" || (t.name.Length > 5 && t.name[0] == 'H' && char.IsDigit(t.name[1]))) return t.name; return ""; }

        // 同名材质只建一次。之后直接改 Materials/M_xxx.mat，重建灰盒不会覆盖
        static Material Mat(Material src, Dictionary<string, Material> cache)
        {
            string n = src.name.Replace(" (Instance)", ""); Material m; if (cache.TryGetValue(n, out m)) return m;
            string dir = Root + "/Materials", path = dir + "/" + n + ".mat"; if (!AssetDatabase.IsValidFolder(dir)) AssetDatabase.CreateFolder(Root, "Materials");
            m = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (m == null)
            {
                var sh = Shader.Find("Universal Render Pipeline/Lit"); if (sh == null) sh = Shader.Find("Standard"); m = new Material(sh) { name = n };
                Color c = src.HasProperty("baseColorFactor") ? src.GetColor("baseColorFactor") : src.HasProperty("_BaseColor") ? src.GetColor("_BaseColor") : Color.gray;
                if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", c); if (m.HasProperty("_Color")) m.SetColor("_Color", c); if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", n == "M_water" ? .9f : n == "M_pave" || n == "M_cobble" ? .35f : .12f);
                if (n == "M_lit" || n == "M_tv") { m.EnableKeyword("_EMISSION"); m.SetColor("_EmissionColor", c * 2f); }
                if (n == "M_cloth" && m.HasProperty("_Cull")) m.SetFloat("_Cull", 0f);
                AssetDatabase.CreateAsset(m, path);
            }
            cache[n] = m; return m;
        }
    }
}
