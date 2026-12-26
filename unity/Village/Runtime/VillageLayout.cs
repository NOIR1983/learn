using System;
using UnityEngine;

namespace WuCun
{
    /// layout.json 的数据结构。坐标是右手系，换算到 Unity 用 VillageAxes。
    [Serializable] public class VillageLayout
    {
        public int version; public Pt spawn; public Lane[] lanes; public Yard[] yards; public House[] houses;
        public House[] overpasses; public View[] views; public Lamp[] lights; public Zone[] fogZones; public Pt[] redSpots; public Floor[] floors; public Door[] doors; public Link[] links; public Slab slab; public Story story;
        [Serializable] public class Pt { public float x, y, z; }
        [Serializable] public class LanePoint { public float x, y, z, width; public string surface; }
        [Serializable] public class Lane { public string id, name, tier; public float length; public LanePoint[] points; }
        [Serializable] public class Yard { public string id; public float x, y, z, radius; }
        [Serializable] public class House { public string node, name, kind, lane; public bool filler; public float x, y, z, fx, fz, width, depth, eave; }
        [Serializable] public class View { public string id, name; public float x, y, z, dx, dy, dz; }
        [Serializable] public class Lamp { public float x, y, z, range; public string color; public bool tv; }
        [Serializable] public class Floor { public float x, z, fx, fz, width, depth, y0, y1; public bool indoor; }
        [Serializable] public class Door { public string id, name; public float x, y, z, fx, fz, side, width, height, angle, opening; public int leaves; public string gate, lane; }
        [Serializable] public class Link { public string id, prompt; public bool oneway; public float ax, ay, az, bx, by, bz; }
        [Serializable] public class Slab { public string node; public float x, z, fx, fz, up, down, floor, width, height; public bool startUp; }
        [Serializable] public class Story { public string[] states; public string topDoor; public Area stage; public Group[] groups; public Item[] items; public Lamp eyeLight; }
        [Serializable] public class Area { public float x, y, z, width, depth; }
        /// flag：1 开过顶门后换，2 上过戏台后换；needs：要等哪一组先换；hidden：这些点都看不见才换，留空就立即换
        [Serializable] public class Group { public string id, needs, opensDoor; public int flag; public Pt[] hidden; }
        /// after：换过以后才摆出来的；when：在哪几个状态里摆着
        [Serializable] public class Item { public string node, group; public int[] when; public bool after; }
        [Serializable] public class Zone { public string id; public float x, y, z, inner, outer, scale; }
    }

    /// 不同 glTF 导入器翻转的轴不一样，所以用模型里的两个标记点反推，不写死。
    public struct VillageAxes
    {
        Vector3 ax, az;
        public static VillageAxes From(Transform root)
        {
            var a = new VillageAxes { ax = Vector3.left, az = Vector3.forward };
            foreach (var t in root.GetComponentsInChildren<Transform>(true))
            {
                if (t.name == "MARK_X") a.ax = root.InverseTransformPoint(t.position) / 10f;
                if (t.name == "MARK_Z") a.az = root.InverseTransformPoint(t.position) / 10f;
            }
            return a;
        }
        public Vector3 To(float x, float y, float z) { return ax * x + Vector3.up * y + az * z; }
    }
}
