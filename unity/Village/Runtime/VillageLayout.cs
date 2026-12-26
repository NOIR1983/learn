using System;
using UnityEngine;

namespace WuCun
{
    /// layout.json 的数据结构。坐标是右手系，换算到 Unity 用 VillageAxes。
    [Serializable] public class VillageLayout
    {
        public int version; public Spawn spawn; public LanePoint[] approach, ford; public Scares scares; public Bugs bugs; public Lane[] lanes; public Yard[] yards; public House[] houses;
        public House[] overpasses; public View[] views; public Lamp[] lights; public Zone[] fogZones; public Pt[] redSpots; public Floor[] floors; public Door[] doors; public Link[] links; public Slab slab; public Story story; public Node[] nodes; public Interior[] interiors;
        [Serializable] public class Spawn { public float x, y, z, fx, fz; }
        /// 含义见 VillageScare.Spot
        [Serializable] public class ScareSpot { public string id, name, door; public Pt at, face, source; public float radius, arm, dwell, delay; public int needs; }
        [Serializable] public class Scares { public string[] sets; public ScareSpot[] spots; }
        [Serializable] public class BugSpot { public string id, name, kind, phase; public int count, flushMin, flushMax; public float size, far, trigger, everyMin, everyMax; public bool sound; public Pt center, box; public Pt[] land, through; }
        [Serializable] public class Stain { public string spot; public Pt center, size; }
        [Serializable] public class Cricket { public Pt at; public float stopZ, freq, gap; public int pulses; }
        [Serializable] public class Bugs { public int max; public float fade, near; public BugSpot[] spots; public Stain[] stains; public Cricket[] crickets; }
        [Serializable] public class Pt { public float x, y, z; }
        [Serializable] public class LanePoint { public float x, y, z, width; public string surface; }
        [Serializable] public class Lane { public string id, name, tier; public float length; public LanePoint[] points; }
        [Serializable] public class Yard { public string id; public float x, y, z, radius; }
        [Serializable] public class House { public string node, name, kind, lane; public bool filler; public float x, y, z, fx, fz, width, depth, eave; }
        [Serializable] public class View { public string id, name; public float x, y, z, dx, dy, dz; }
        [Serializable] public class Lamp { public float x, y, z, range; public string color; public bool tv; public string[] groups; public bool[] table; public string lamp; }
        [Serializable] public class Floor { public string tag; public float x, z, fx, fz, width, depth, y0, y1; public bool indoor; }
        [Serializable] public class Prop { public string name; public float x, z; }
        /// 掏空的屋：fx,fz 朝门外；upper 是楼上各层的标高；look 只能隔窗看；red、white 写着上山、下山各摆什么
        [Serializable] public class Interior { public string id, name, node, red, white; public bool look; public float x, y, z, fx, fz, width, depth, height; public float[] upper; public Prop[] props; }
        [Serializable] public class Door { public string id, name; public float x, y, z, fx, fz, side, width, height, angle, opening, ajar; public int leaves; public string gate, lane, room; public bool flip; }
        [Serializable] public class Link { public string id, prompt; public bool oneway; public float ax, ay, az, bx, by, bz; }
        [Serializable] public class Slab { public string node; public float x, z, fx, fz, up, down, floor, width, height; public bool startUp; public Pt[] handles; public Area hole; public Ladder ladder; }
        /// 吊梯两节的节点名、放下时才有的踏面、收起时才有的楼板；x,y,z 合页，dx,dz 伸出去的方向
        [Serializable] public class Ladder { public string top, low, walk, hatch; public float x, y, z, dx, dz, angle, slide; }
        [Serializable] public class Node { public string name; public bool solid; }
        [Serializable] public class Story { public string[] states; public string topDoor, shutDoor; public Area stage, shrine, shut, leave; public Pt village; public Pt[] turnBack; public float watch, idle, stay, turnAt; public LampPlan lampPlan; public Room[] rooms; public Group[] groups; public Item[] items; public Lamp eyeLight; }
        [Serializable] public class Area { public float x, z, fx, fz, width, depth, y0, y1; }
        [Serializable] public class Room { public string name; public Area[] areas; }
        /// 含义见 VillageStory.Group
        [Serializable] public class Group { public string id, opensDoor, room; public string[] needs; public int flag; public bool behind; public Pt[] hidden; }
        [Serializable] public class Item { public string node; public string[] groups; public bool[] table; public string lamp; }
        /// 灯的时刻表，含义见 VillageStory.Lamp
        [Serializable] public class LampPlan { public float end, quiet, near, black, recover, torch; public PlanLamp[] lamps; }
        [Serializable] public class PlanLamp { public string id, name; public float x, y, z; public bool house; public bool[] on; public float[] off, flick; }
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
