using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEngine;

namespace WuCun.EditorTools
{
    /// 按 Textures/材质清单.json 建 URP Lit 材质。换图：同名文件盖掉 Textures 里的，再点“雾村/重新套用材质库”。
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

        [MenuItem("雾村/重新套用材质库")]
        public static void ApplyAll()
        {
            cached = null; Find(""); int n = 0;
            foreach (var e in cached.materials) { var m = AssetDatabase.LoadAssetAtPath<Material>(Root + "/Materials/" + e.name + ".mat"); if (m != null && Apply(m, e, true)) n++; }
            AssetDatabase.SaveAssets(); Debug.Log("[雾村] 套用了 " + n + " 个材质。没建过灰盒的话，先点“搭建灰盒场景”。");
        }

        /// 贴图齐全才动手；force 为假时，已经挂过颜色图的材质不改，免得盖掉手调的结果。
        public static bool Apply(Material m, Entry e, bool force)
        {
            if (m == null || e == null || !m.HasProperty("_BaseMap")) return false;
            if (!force && m.GetTexture("_BaseMap") != null) return false;
            var c = Load(Dir + "/" + e.color, true, false); var nrm = Load(Dir + "/" + e.normal, false, true); if (c == null || nrm == null) { Debug.LogWarning("[雾村] 缺贴图：" + e.label + "（" + e.name + "）"); return false; }
            var t = new Vector2(e.tilingU, e.tilingV); m.SetTexture("_BaseMap", c); m.SetTextureScale("_BaseMap", t); if (e.name != "M_cloth") m.SetColor("_BaseColor", Color.white);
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

        static Texture2D Load(string path, bool srgb, bool normal)
        {
            var im = AssetImporter.GetAtPath(path) as TextureImporter; if (im == null) return null;
            var type = normal ? TextureImporterType.NormalMap : TextureImporterType.Default; bool dirty = false;
            if (im.textureType != type) { im.textureType = type; dirty = true; }
            if (!normal && im.sRGBTexture != srgb) { im.sRGBTexture = srgb; dirty = true; }
            if (im.wrapMode != TextureWrapMode.Repeat) { im.wrapMode = TextureWrapMode.Repeat; dirty = true; }
            if (im.anisoLevel != 8) { im.anisoLevel = 8; dirty = true; }
            if (dirty) im.SaveAndReimport(); return AssetDatabase.LoadAssetAtPath<Texture2D>(path);
        }
    }
}
