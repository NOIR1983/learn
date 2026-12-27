// 灰盒用的最简受光着色器：基础贴图 × 底色 × 顶点色，外加法线、遮罩、裁切。属性名同 URP Lit，两边切换不丢贴图。
// 顶点色怎么存的见 tools/export.js 开头：rgb = 线性颜色 / 2，已含遮蔽；a = 遮蔽。
// _VertexColor 是总强度，0 等于没有顶点色；_VertexShade 只管遮蔽那一份，0 时染色还在。用烘焙光照时把 _VertexShade 调到 0。
Shader "WuCun/VillageLit"
{
    Properties
    {
        [MainTexture] _BaseMap("颜色", 2D) = "white" {}
        [MainColor] _BaseColor("底色", Color) = (1, 1, 1, 1)
        _VertexColor("顶点色总强度", Range(0, 1)) = 1
        _VertexShade("其中遮蔽的强度（烘焙时调 0）", Range(0, 1)) = 1
        [Normal] _BumpMap("法线", 2D) = "bump" {}
        _BumpScale("法线强度", Float) = 1
        _MetallicGlossMap("遮罩 R 金属 A 光滑", 2D) = "white" {}
        _Metallic("金属", Range(0, 1)) = 0
        _Smoothness("光滑", Range(0, 1)) = .12
        _OcclusionMap("遮蔽图 G", 2D) = "white" {}
        _OcclusionStrength("遮蔽图强度", Range(0, 1)) = 1
        [HDR] _EmissionColor("自发光（乘顶点色）", Color) = (0, 0, 0, 1)
        [Toggle(_ALPHATEST_ON)] _AlphaClip("裁切", Float) = 0
        _Cutoff("裁切阈值", Range(0, 1)) = .4
        [Enum(UnityEngine.Rendering.CullMode)] _Cull("剔除", Float) = 2
        _Offset("深度偏移（贴纸用 -1）", Float) = 0
    }
    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }
        Cull [_Cull]
        Offset [_Offset], [_Offset]

        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        CBUFFER_START(UnityPerMaterial)
            float4 _BaseMap_ST; half4 _BaseColor; half4 _EmissionColor;
            half _VertexColor; half _VertexShade; half _BumpScale; half _Metallic; half _Smoothness; half _OcclusionStrength; half _Cutoff;
            float _AlphaClip; float _Cull; float _Offset;
        CBUFFER_END
        TEXTURE2D(_BaseMap); SAMPLER(sampler_BaseMap);

        half3 VertexTint(half4 c)      // 先把遮蔽除掉得到染色，再按强度乘回来
        {
            half3 tint = min(c.rgb * 2.0h / max(c.a, .004h), 4.0h);
            return lerp(half3(1.0h, 1.0h, 1.0h), tint * lerp(1.0h, c.a, _VertexShade), _VertexColor);
        }
        void Clip(half a)
        {
            #if defined(_ALPHATEST_ON)
                clip(a * _BaseColor.a - _Cutoff);
            #endif
        }
        ENDHLSL

        // 只走前向：渲染器设成延迟时，这一遍也照样画
        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode" = "UniversalForwardOnly" }
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma shader_feature_local _NORMALMAP
            #pragma shader_feature_local_fragment _ALPHATEST_ON
            #pragma shader_feature_local_fragment _METALLICSPECGLOSSMAP
            #pragma shader_feature_local_fragment _OCCLUSIONMAP
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
            #pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
            #pragma multi_compile_fragment _ _ADDITIONAL_LIGHT_SHADOWS
            #pragma multi_compile_fragment _ _SHADOWS_SOFT
            #pragma multi_compile_fragment _ _SCREEN_SPACE_OCCLUSION
            #pragma multi_compile_fragment _ _REFLECTION_PROBE_BLENDING
            #pragma multi_compile_fragment _ _REFLECTION_PROBE_BOX_PROJECTION
            #pragma multi_compile _ _FORWARD_PLUS
            #pragma multi_compile _ LIGHTMAP_SHADOW_MIXING
            #pragma multi_compile _ SHADOWS_SHADOWMASK
            #pragma multi_compile _ DIRLIGHTMAP_COMBINED
            #pragma multi_compile _ LIGHTMAP_ON
            #pragma multi_compile_fog
            #pragma multi_compile_instancing
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            TEXTURE2D(_BumpMap); SAMPLER(sampler_BumpMap);
            TEXTURE2D(_MetallicGlossMap); SAMPLER(sampler_MetallicGlossMap);
            TEXTURE2D(_OcclusionMap); SAMPLER(sampler_OcclusionMap);

            struct Attributes
            {
                float4 positionOS : POSITION; float3 normalOS : NORMAL; float4 tangentOS : TANGENT; float2 uv : TEXCOORD0; float2 lightmapUV : TEXCOORD1; half4 color : COLOR;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };
            struct Varyings
            {
                float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; float3 positionWS : TEXCOORD1; half3 normalWS : TEXCOORD2; half4 tangentWS : TEXCOORD3; half3 tint : TEXCOORD4; half4 fogAndLight : TEXCOORD5;
                DECLARE_LIGHTMAP_OR_SH(lightmapUV, vertexSH, 6);
                UNITY_VERTEX_INPUT_INSTANCE_ID
                UNITY_VERTEX_OUTPUT_STEREO
            };

            Varyings Vert(Attributes v)
            {
                Varyings o = (Varyings)0;
                UNITY_SETUP_INSTANCE_ID(v); UNITY_TRANSFER_INSTANCE_ID(v, o); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
                VertexPositionInputs p = GetVertexPositionInputs(v.positionOS.xyz); VertexNormalInputs n = GetVertexNormalInputs(v.normalOS, v.tangentOS);
                o.positionCS = p.positionCS; o.positionWS = p.positionWS; o.uv = TRANSFORM_TEX(v.uv, _BaseMap); o.normalWS = n.normalWS; o.tangentWS = half4(n.tangentWS, v.tangentOS.w * GetOddNegativeScale()); o.tint = VertexTint(v.color);
                o.fogAndLight = half4(ComputeFogFactor(p.positionCS.z), VertexLighting(p.positionWS, n.normalWS));
                OUTPUT_LIGHTMAP_UV(v.lightmapUV, unity_LightmapST, o.lightmapUV); OUTPUT_SH(o.normalWS, o.vertexSH);
                return o;
            }

            half4 Frag(Varyings i, bool front : SV_IsFrontFace) : SV_Target
            {
                UNITY_SETUP_INSTANCE_ID(i); UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
                half4 c = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv); Clip(c.a);
                SurfaceData s = (SurfaceData)0; s.albedo = c.rgb * _BaseColor.rgb * i.tint; s.alpha = 1.0h; s.metallic = _Metallic; s.smoothness = _Smoothness; s.occlusion = 1.0h; s.normalTS = half3(0.0h, 0.0h, 1.0h); s.emission = _EmissionColor.rgb * i.tint;
                #if defined(_METALLICSPECGLOSSMAP)
                    half4 m = SAMPLE_TEXTURE2D(_MetallicGlossMap, sampler_MetallicGlossMap, i.uv); s.metallic = m.r; s.smoothness = m.a * _Smoothness;
                #endif
                #if defined(_OCCLUSIONMAP)
                    s.occlusion = lerp(1.0h, SAMPLE_TEXTURE2D(_OcclusionMap, sampler_OcclusionMap, i.uv).g, _OcclusionStrength);
                #endif
                half3 n = i.normalWS;
                #if defined(_NORMALMAP)
                    s.normalTS = UnpackNormalScale(SAMPLE_TEXTURE2D(_BumpMap, sampler_BumpMap, i.uv), _BumpScale);
                    n = TransformTangentToWorld(s.normalTS, half3x3(i.tangentWS.xyz, i.tangentWS.w * cross(i.normalWS, i.tangentWS.xyz), i.normalWS));
                #endif
                InputData d = (InputData)0; d.positionWS = i.positionWS; d.positionCS = i.positionCS; d.normalWS = NormalizeNormalPerPixel(front ? n : -n); d.viewDirectionWS = GetWorldSpaceNormalizeViewDir(i.positionWS);
                d.shadowCoord = TransformWorldToShadowCoord(i.positionWS); d.fogCoord = InitializeInputDataFog(float4(i.positionWS, 1.0), i.fogAndLight.x); d.vertexLighting = i.fogAndLight.yzw;
                d.bakedGI = SAMPLE_GI(i.lightmapUV, i.vertexSH, d.normalWS); d.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(i.positionCS); d.shadowMask = SAMPLE_SHADOWMASK(i.lightmapUV);
                half4 o = UniversalFragmentPBR(d, s); o.rgb = MixFog(o.rgb, d.fogCoord); o.a = 1.0h;
                return o;
            }
            ENDHLSL
        }

        Pass
        {
            Name "ShadowCaster"
            Tags { "LightMode" = "ShadowCaster" }
            ColorMask 0
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma shader_feature_local_fragment _ALPHATEST_ON
            #pragma multi_compile_instancing
            #pragma multi_compile_vertex _ _CASTING_PUNCTUAL_LIGHT_SHADOW
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"
            float3 _LightDirection; float3 _LightPosition;
            struct Attributes { float4 positionOS : POSITION; float3 normalOS : NORMAL; float2 uv : TEXCOORD0; UNITY_VERTEX_INPUT_INSTANCE_ID };
            struct Varyings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; };
            Varyings Vert(Attributes v)
            {
                Varyings o; UNITY_SETUP_INSTANCE_ID(v); float3 p = TransformObjectToWorld(v.positionOS.xyz), n = TransformObjectToWorldNormal(v.normalOS);
                #if defined(_CASTING_PUNCTUAL_LIGHT_SHADOW)
                    float3 l = normalize(_LightPosition - p);
                #else
                    float3 l = _LightDirection;
                #endif
                float4 c = TransformWorldToHClip(ApplyShadowBias(p, n, l));
                #if UNITY_REVERSED_Z
                    c.z = min(c.z, UNITY_NEAR_CLIP_VALUE);
                #else
                    c.z = max(c.z, UNITY_NEAR_CLIP_VALUE);
                #endif
                o.positionCS = c; o.uv = TRANSFORM_TEX(v.uv, _BaseMap); return o;
            }
            half4 Frag(Varyings i) : SV_Target { Clip(SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv).a); return 0; }
            ENDHLSL
        }

        Pass
        {
            Name "DepthOnly"
            Tags { "LightMode" = "DepthOnly" }
            ColorMask R
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma shader_feature_local_fragment _ALPHATEST_ON
            #pragma multi_compile_instancing
            struct Attributes { float4 positionOS : POSITION; float2 uv : TEXCOORD0; UNITY_VERTEX_INPUT_INSTANCE_ID };
            struct Varyings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; UNITY_VERTEX_OUTPUT_STEREO };
            Varyings Vert(Attributes v) { Varyings o = (Varyings)0; UNITY_SETUP_INSTANCE_ID(v); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o); o.positionCS = TransformObjectToHClip(v.positionOS.xyz); o.uv = TRANSFORM_TEX(v.uv, _BaseMap); return o; }
            half Frag(Varyings i) : SV_Target { Clip(SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv).a); return i.positionCS.z; }
            ENDHLSL
        }

        // 屏幕空间遮蔽要用的深度和法线
        Pass
        {
            Name "DepthNormalsOnly"
            Tags { "LightMode" = "DepthNormalsOnly" }
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma shader_feature_local_fragment _ALPHATEST_ON
            #pragma multi_compile_instancing
            struct Attributes { float4 positionOS : POSITION; float3 normalOS : NORMAL; float2 uv : TEXCOORD0; UNITY_VERTEX_INPUT_INSTANCE_ID };
            struct Varyings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; half3 normalWS : TEXCOORD1; UNITY_VERTEX_OUTPUT_STEREO };
            Varyings Vert(Attributes v) { Varyings o = (Varyings)0; UNITY_SETUP_INSTANCE_ID(v); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o); o.positionCS = TransformObjectToHClip(v.positionOS.xyz); o.uv = TRANSFORM_TEX(v.uv, _BaseMap); o.normalWS = TransformObjectToWorldNormal(v.normalOS); return o; }
            half4 Frag(Varyings i, bool front : SV_IsFrontFace) : SV_Target { Clip(SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv).a); half3 n = normalize(i.normalWS); return half4(front ? n : -n, 0.0h); }
            ENDHLSL
        }

        // 烘焙时反弹光的颜色：同样乘染色，遮蔽按 _VertexShade
        Pass
        {
            Name "Meta"
            Tags { "LightMode" = "Meta" }
            Cull Off
            HLSLPROGRAM
            #pragma target 3.0
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma shader_feature_local_fragment _ALPHATEST_ON
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/MetaInput.hlsl"
            struct Attributes { float4 positionOS : POSITION; float2 uv : TEXCOORD0; float2 uv1 : TEXCOORD1; float2 uv2 : TEXCOORD2; half4 color : COLOR; };
            struct Varyings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; half3 tint : TEXCOORD1; };
            Varyings Vert(Attributes v) { Varyings o = (Varyings)0; o.positionCS = UnityMetaVertexPosition(v.positionOS.xyz, v.uv1, v.uv2); o.uv = TRANSFORM_TEX(v.uv, _BaseMap); o.tint = VertexTint(v.color); return o; }
            half4 Frag(Varyings i) : SV_Target
            {
                half4 c = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv); Clip(c.a);
                MetaInput m = (MetaInput)0; m.Albedo = c.rgb * _BaseColor.rgb * i.tint; m.Emission = _EmissionColor.rgb * i.tint; return UnityMetaFragment(m);
            }
            ENDHLSL
        }
    }
    FallBack "Universal Render Pipeline/Lit"
}
