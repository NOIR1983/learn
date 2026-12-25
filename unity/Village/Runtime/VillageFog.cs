using UnityEngine;

namespace WuCun
{
    /// 按玩家位置调雾：戏台和村口变薄，腹地封死。挂在场景根上。
    public class VillageFog : MonoBehaviour
    {
        [System.Serializable] public struct Zone { public Vector3 center; public float inner, outer, scale; }
        public Transform player;
        [Range(0f, .2f)] public float baseDensity = .06f;
        public float easeSeconds = 1.2f;
        public Zone[] zones = new Zone[0];

        void Update()
        {
            if (player == null) return;
            float k = 1f;
            foreach (var z in zones)
            {
                var d = player.position - z.center; d.y = 0f;
                k = Mathf.Min(k, Mathf.Lerp(z.scale, 1f, Mathf.SmoothStep(0f, 1f, Mathf.InverseLerp(z.inner, z.outer, d.magnitude))));
            }
            RenderSettings.fogDensity = Mathf.Lerp(RenderSettings.fogDensity, baseDensity * k, 1f - Mathf.Exp(-Time.deltaTime / Mathf.Max(.01f, easeSeconds)));
        }
    }
}
