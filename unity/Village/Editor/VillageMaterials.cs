using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEngine;

namespace WuCun.EditorTools
{
    /// 按 Textures/材质清单.json 挂贴图。着色器用 Shaders/VillageLit（URP Lit 不读顶点色，灰盒的染色和遮蔽都在顶点上）。换图：同名文件盖掉 Textures 里的，再点“雾村/重新套用材质库”。
    public static class VillageMaterials
    {
        const string Root = "Assets/Village", Dir = Root + "/Textures", Gen = Dir + "/Generated";

        [System.Serializable] public class Entry { public string name, label, color, normal, mask, note; public float tilingU = 1f, tilingV = 1f, metres = 1f, normalScale = 1f; }
        [System.Serializable] public class Manifest { public string normalConvention; public List<Entry> materials = new List<Entry>(); }

        static Manifest cached;
        public static Entry Find(string name)
        {
            if (cached == null) { var p = Dir + "/材质清单.json"; cached = File.Exists(p) ? JsonUtility.FromJson<Manifest>(File.ReadAllText(p)) : new Manifest(); if (cached == null) cached = new Manifest(); }
            return cached.materials.Find(e => e.name == name);
        }

        // 透明片：图由网页画布画好，导出时一起写进 Textures。对联、囍字、标语、封条都在 paper 那张上
        static readonly string[] Cards = { "M_paper", "M_grass", "M_vine", "M_bamboo", "M_leaf" };

        public static Shader Lit() { var s = Shader.Find("WuCun/VillageLit"); return s != null ? s : Shader.Find("Universal Render Pipeline/Lit"); }

        /// 旧材质还停在 URP Lit 上的，换成带顶点色的，同名属性原样留着。只换一次：之后你手动换回 Lit 或换成别的，不会再动。
        public static void Upgrade(Material m)
        {
            var s = Shader.Find("WuCun/VillageLit"); if (s == null) { Debug.LogWarning("[雾村] 找不到着色器 WuCun/VillageLit，顶点色不会显示"); return; }
            if (m.GetTag("WuCunVC", false, "") == "1") return;
            if (m.shader != null && m.shader.name == "Universal Render Pipeline/Lit") m.shader = s; if (m.shader != s) return;
            m.SetOverrideTag("WuCunVC", "1"); if (m.name == "M_cloth" || m.name == "M_prop" || m.name == "M_coffin" || m.name == "M_scum") m.SetColor("_BaseColor", Color.white);      // 这几样的颜色全在顶点上
            EditorUtility.SetDirty(m);
        }

        /// 透明片：挂图、开裁切、双面。贴纸往外偏一点，免得和墙面打架
        public static bool ApplyCard(Material m)
        {
            if (System.Array.IndexOf(Cards, m.name) < 0 || m.GetTexture("_BaseMap") != null) return false;
            string p = Dir + "/" + m.name.Substring(2) + "_颜色.png"; var c = Load(p, true, false, true); if (c == null) { Debug.LogWarning("[雾村] 缺透明贴图 " + p); return false; }
            bool paper = m.name == "M_paper"; m.SetTexture("_BaseMap", c); m.SetColor("_BaseColor", Color.white); m.SetFloat("_AlphaClip", 1f); m.EnableKeyword("_ALPHATEST_ON"); m.SetFloat("_Cutoff", paper ? .3f : .4f); m.SetFloat("_Cull", paper ? 2f : 0f); if (m.HasProperty("_Offset")) m.SetFloat("_Offset", paper ? -1f : 0f);
            m.SetFloat("_Smoothness", .05f); m.SetOverrideTag("RenderType", "TransparentCutout"); m.renderQueue = (int)UnityEngine.Rendering.RenderQueue.AlphaTest; EditorUtility.SetDirty(m); return true;
        }

        [MenuItem("雾村/顶点遮蔽/关（用烘焙光照时）")] public static void ShadeOff() { Shade(0f); }
        [MenuItem("雾村/顶点遮蔽/开（没烘焙时）")] public static void ShadeOn() { Shade(1f); }
        static void Shade(float v)
        {
            int n = 0; foreach (var id in AssetDatabase.FindAssets("t:Material", new[] { Root + "/Materials" })) { var m = AssetDatabase.LoadAssetAtPath<Material>(AssetDatabase.GUIDToAssetPath(id)); if (m == null || !m.HasProperty("_VertexShade")) continue; m.SetFloat("_VertexShade", v); EditorUtility.SetDirty(m); n++; }
            AssetDatabase.SaveAssets(); Debug.Log("[雾村] " + n + " 个材质的顶点遮蔽强度改成 " + v + "，染色不受影响。");
        }

        [MenuItem("雾村/重新套用材质库")]
        public static void ApplyAll()
        {
            cached = null; Find(""); int n = 0;
            foreach (var e in cached.materials) { var m = AssetDatabase.LoadAssetAtPath<Material>(Root + "/Materials/" + e.name + ".mat"); if (m == null) continue; Upgrade(m); if (Apply(m, e, true)) n++; }
            foreach (var c in Cards) { var m = AssetDatabase.LoadAssetAtPath<Material>(Root + "/Materials/" + c + ".mat"); if (m == null) continue; Upgrade(m); if (ApplyCard(m)) n++; }
            AssetDatabase.SaveAssets(); Debug.Log("[雾村] 套用了 " + n + " 个材质。没建过灰盒的话，先点“搭建灰盒场景”。");
        }

        /// 贴图齐全才动手；force 为假时，已经挂过颜色图的材质不改，免得盖掉手调的结果。
        public static bool Apply(Material m, Entry e, bool force)
        {
            if (m == null || e == null || !m.HasProperty("_BaseMap")) return false;
            if (!force && m.GetTexture("_BaseMap") != null) return false;
            var c = Load(Dir + "/" + e.color, true, false); var nrm = Load(Dir + "/" + e.normal, false, true); if (c == null || nrm == null) { Debug.LogWarning("[雾村] 缺贴图：" + e.label + "（" + e.name + "）"); return false; }
            var t = new Vector2(e.tilingU, e.tilingV); m.SetTexture("_BaseMap", c); m.SetTextureScale("_BaseMap", t); if (e.name != "M_cloth" || m.HasProperty("_VertexShade")) m.SetColor("_BaseColor", Color.white);
            m.SetTexture("_BumpMap", nrm); m.SetFloat("_BumpScale", e.normalScale); m.EnableKeyword("_NORMALMAP");
            var g = Pack(e); if (g != null) { m.SetTexture("_MetallicGlossMap", g); m.EnableKeyword("_METALLICSPECGLOSSMAP"); m.SetFloat("_Smoothness", 1f); m.SetTexture("_OcclusionMap", g); m.SetFloat("_OcclusionStrength", .8f); m.EnableKeyword("_OCCLUSIONMAP"); }
            EditorUtility.SetDirty(m); return true;
        }

        // URP Lit 要的是：R 金属、G 遮蔽、A 光滑。我们的遮罩是 R 遮蔽、G 粗糙，这里换一次通道存成 png
        static Texture2D Pack(Entry e)
        {
            string src = Dir + "/" + e.mask, dst = Gen + "/" + e.name + "_URP.png"; if (!File.Exists(src)) return null;
            if (!File.Exists(dst) || File.GetLastWriteTimeUtc(dst) < File.GetLastWriteTimeUtc(src))
            {
                var a = new Texture2D(2, 2, TextureFormat.RGBA32, false, true); if (!ImageConversion.LoadImage(a, File.ReadAllBytes(src))) { Object.DestroyImmediate(a); return null; }
                var p = a.GetPixels32(); for (int i = 0; i < p.Length; i++) p[i] = new Color32(0, p[i].r, 0, (byte)(255 - p[i].g));
                var b = new Texture2D(a.width, a.height, TextureFormat.RGBA32, false, true); b.SetPixels32(p); b.Apply(); if (!AssetDatabase.IsValidFolder(Gen)) AssetDatabase.CreateFolder(Dir, "Generated"); File.WriteAllBytes(dst, ImageConversion.EncodeToPNG(b)); Object.DestroyImmediate(a); Object.DestroyImmediate(b); AssetDatabase.ImportAsset(dst);
            }
            return Load(dst, false, false);
        }

        static Texture2D Load(string path, bool srgb, bool normal, bool card = false)
        {
            var im = AssetImporter.GetAtPath(path) as TextureImporter; if (im == null) return null;
            var type = normal ? TextureImporterType.NormalMap : TextureImporterType.Default; bool dirty = false;
            if (im.textureType != type) { im.textureType = type; dirty = true; }
            if (!normal && im.sRGBTexture != srgb) { im.sRGBTexture = srgb; dirty = true; }
            var wrap = card ? TextureWrapMode.Clamp : TextureWrapMode.Repeat; if (im.wrapMode != wrap) { im.wrapMode = wrap; dirty = true; }
            if (card && !im.alphaIsTransparency) { im.alphaIsTransparency = true; im.mipMapsPreserveCoverage = true; im.alphaTestReferenceValue = .4f; dirty = true; }      // 边上的颜色往外扩，远了叶子不变稀
            if (im.anisoLevel != 8) { im.anisoLevel = 8; dirty = true; }
            if (dirty) im.SaveAndReimport(); return AssetDatabase.LoadAssetAtPath<Texture2D>(path);
        }
    }
}
