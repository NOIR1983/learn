// 换主将只改这一个文件。键是主将编号：0 赤羽剑姬，1 星轨术师，2 白狮将军。
// 改完在 05D/src 里运行 python3 打包.py。每一项的含义见 05D/说明.md。
window.D5_HEROES={
 0:{file:'样模-赤羽.glb',material:'sample',sample:'akaha',raw:true,zoom:1,x:0,y:0,yaw:.52,
    clips:{idle:'idle',play:'play',slash:'slash',hit:'hit',skill:"skill",press:"press"}},
 1:{file:'样模-星轨.glb',material:'sample',sample:'hoshi',raw:true,zoom:1,x:0,y:0,yaw:.46,
    clips:{idle:'idle',play:'play',slash:'slash',hit:'hit',skill:"skill",press:"press"}},
 2:{file:'样模-白狮.glb',material:'sample',sample:'shiro',raw:true,zoom:1,x:0,y:0,yaw:.5,
    clips:{idle:'idle',play:'play',slash:'slash',hit:'hit',skill:"skill",press:"press"}},
}
// 正式模型照这样写（没写的项用默认值）：
// 2:{file:'白狮-B09.glb',material:'toon',yaw:.5,clips:{idle:'待机',play:'出牌',press:'受压',skill:'领袖技'}}
