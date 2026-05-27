(() => {
  "use strict";

  const STORAGE_KEYS = {
    lastEnding: "lopnor.lastEnding",
    bestProgress: "lopnor.bestProgress",
  };
  const RESTART_COPY = "重新开始";
  const MAX_TURNS = 18;

  const STAT_META = [
    { key: "hydration", label: "水分", english: "Hydration" },
    { key: "stamina", label: "体力", english: "Stamina" },
    { key: "sanity", label: "精神", english: "Sanity" },
    { key: "bearing", label: "方位感", english: "Bearing" },
    { key: "load", label: "载重", english: "Load" },
  ];

  const RISK_LABELS = {
    lostRisk: "迷失",
    heatInjuryRisk: "热伤",
    saltCrustRisk: "盐壳",
    mirageRisk: "幻觉",
  };

  const TERRAINS = [
    {
      name: "盐壳荒原",
      text: "白色盐壳铺到视线尽头，脚下每一步都像踩在旧骨头上。没有坐标，只有罗盘和反复校对的方向感。",
    },
    {
      name: "雅丹迷宫",
      text: "风蚀土墙把远处切成许多相似的门。每个缺口都像出口，也都像把人带回原处。",
    },
    {
      name: "干涸湖床",
      text: "湖已经不在，湖床还保留着发亮的边界。热光贴着地面游走，像一层没有水的潮汐。",
    },
    {
      name: "废弃路标",
      text: "几根歪斜的铁杆从沙里伸出，箭头被风磨平，只剩冷硬的轮廓和不可信的方向。",
    },
    {
      name: "风蚀遗址",
      text: "残墙半埋在碎石里，阴影很薄。无线电偶尔吐出杂音，像有人在很远的地方翻动纸页。",
    },
    {
      name: "补给点幻影",
      text: "远处似乎有油桶、篷布和直立的标识。靠近之前，任何希望都只能算作风险的一种形状。",
    },
    {
      name: "风沙走廊",
      text: "横风从低处扫过，沙粒打在护目镜上。所有边界都在移动，只有疲惫保持稳定。",
    },
    {
      name: "撤离边缘",
      text: "地平线变得稍微低了一点，像有人把出口放在很远处。最后一段路不再给人犯错的余地。",
    },
  ];

  const WEATHERS = ["干热", "横风", "风沙", "冷夜", "白雾", "死静"];

  const PASSIVE_EFFECTS = {
    干热: {
      stats: { hydration: -3, stamina: -1 },
      risks: { heatInjuryRisk: 4 },
      text: "干热压住呼吸，水分消耗比记录上更快。",
    },
    横风: {
      stats: { stamina: -2, bearing: -1 },
      risks: { lostRisk: 3 },
      text: "横风把脚印削浅，回头时已经看不清来路。",
    },
    风沙: {
      stats: { hydration: -2, bearing: -4 },
      risks: { lostRisk: 5, mirageRisk: 2 },
      text: "风沙遮住远处标记，方向判断开始抖动。",
    },
    冷夜: {
      stats: { stamina: -2, sanity: -2 },
      risks: { heatInjuryRisk: -2 },
      text: "夜冷得很干净，体力被一点点取走。",
    },
    白雾: {
      stats: { bearing: -3, sanity: -1 },
      risks: { lostRisk: 4, mirageRisk: 3 },
      text: "白雾没有水气，只把距离揉成一团。",
    },
    死静: {
      stats: { sanity: -3 },
      risks: { mirageRisk: 4 },
      text: "周围安静到不合理，连自己的判断都显得陌生。",
    },
  };

  const TERRAIN_EFFECTS = {
    盐壳荒原: { risks: { saltCrustRisk: 3 }, stats: { stamina: -1 } },
    雅丹迷宫: { risks: { lostRisk: 4 }, stats: { bearing: -1 } },
    干涸湖床: { risks: { heatInjuryRisk: 3, mirageRisk: 2 }, stats: { hydration: -1 } },
    废弃路标: { risks: { lostRisk: -2 }, stats: { sanity: -1 } },
    风蚀遗址: { risks: { lostRisk: 1 }, stats: { sanity: -1 } },
    补给点幻影: { risks: { mirageRisk: 6 }, stats: { sanity: -2 } },
    风沙走廊: { risks: { lostRisk: 5 }, stats: { bearing: -2 } },
    撤离边缘: { risks: { heatInjuryRisk: 2, lostRisk: 2 }, stats: { stamina: -1 } },
  };

  const ENDINGS = {
    success: {
      id: "ending-success",
      title: "成功撤离：穿越盐白之地",
      tone: "victory",
      description:
        "撤离点的灯被风切得很碎，但它确实存在。你把记录本合上，盐白之地留在身后，没有给出解释。",
    },
    badVictory: {
      id: "ending-bad-victory",
      title: "糟糕的胜利：抵达撤离点但身体已撑不住",
      tone: "victory",
      description:
        "你抵达了撤离边缘，却几乎无法站稳。记录显示穿越完成，身体给出的答案更冷：这次胜利只剩下形式。",
    },
    lost: {
      id: "ending-lost",
      title: "迷失：地图仍在，方向已经不存在",
      tone: "failure",
      description:
        "地图没有破，罗盘也没有碎。只是每一个方向都开始指向同一片空白，最后连原地都不再可靠。",
    },
    dehydration: {
      id: "ending-dehydration",
      title: "脱水：最后一口水",
      tone: "failure",
      description:
        "最后一口水没有带来缓解，只让喉咙记住了空瓶的重量。风继续吹，记录停在半句之后。",
    },
    heat: {
      id: "ending-heat",
      title: "热伤：白昼把影子烧没",
      tone: "failure",
      description:
        "白昼不再像天气，更像一道迟到的判决。影子缩到脚下，然后被热光彻底擦掉。",
    },
    salt: {
      id: "ending-salt",
      title: "盐壳陷落：地面不是地面",
      tone: "failure",
      description:
        "空响从脚下传来时已经太晚。盐壳像薄纸一样断开，所谓地面只是暂时保持沉默的陷阱。",
    },
    mirage: {
      id: "ending-mirage",
      title: "幻觉追逐：追着湖光离开路线",
      tone: "failure",
      description:
        "湖光一直在前方，比罗盘更温柔，也更残忍。你追过去，路线在身后安静地合拢。",
    },
    waiting: {
      id: "ending-waiting",
      title: "原地等待：救援没有听见风声",
      tone: "failure",
      description:
        "你把希望固定在原地，像固定一顶会被风掀走的帐篷。无线电只有白噪，风声没有把消息带给任何人。",
    },
    exhausted: {
      id: "ending-exhausted",
      title: "无法继续移动：脚步停在风里",
      tone: "failure",
      description:
        "体力先于路线耗尽。撤离方向仍写在记录里，但脚步已经不再执行任何命令。",
    },
    collapse: {
      id: "ending-collapse",
      title: "判断崩溃：无线电只剩白噪",
      tone: "failure",
      description:
        "你听见太多不存在的回应。等到杂音停下，真正消失的是判断本身。",
    },
  };

  const EVENTS = [
    {
      id: "event-salt-hollow-echo",
      terrains: ["盐壳荒原", "干涸湖床"],
      text: "盐壳下传来短促空响，像有一层薄门被你踩了一下。",
      hint: "脚下的可靠感变差了。",
      stats: { stamina: -2 },
      risks: { saltCrustRisk: 7 },
      delayed: "salt",
    },
    {
      id: "event-salt-white-glare",
      terrains: ["盐壳荒原"],
      weather: ["干热", "死静"],
      text: "白色反光从四面抬起，所有阴影都被压得很浅。",
      hint: "热光让距离判断变得迟钝。",
      stats: { hydration: -3, sanity: -2 },
      risks: { heatInjuryRisk: 5, mirageRisk: 4 },
    },
    {
      id: "event-salt-crack-line",
      terrains: ["盐壳荒原"],
      text: "一道裂线贴着靴尖延伸，随后消失在盐粉下面。",
      hint: "危险没有当场发生，但被记录了下来。",
      stats: { bearing: -1 },
      risks: { saltCrustRisk: 9 },
      delayed: "salt",
    },
    {
      id: "event-yadan-repeated-gate",
      terrains: ["雅丹迷宫"],
      text: "你穿过两个相似的风蚀缺口，第三个缺口像前两个的回声。",
      hint: "路线感被复制品消耗。",
      stats: { bearing: -5 },
      risks: { lostRisk: 8 },
    },
    {
      id: "event-yadan-shadow-pocket",
      terrains: ["雅丹迷宫", "风蚀遗址"],
      text: "土墙背后有一块狭窄阴影，短暂得像档案里的空行。",
      hint: "身体得到一点缓冲。",
      stats: { stamina: 3, sanity: 1 },
      risks: { heatInjuryRisk: -3 },
    },
    {
      id: "event-yadan-sand-turn",
      terrains: ["雅丹迷宫", "风沙走廊"],
      weather: ["横风", "风沙"],
      text: "风把沙脊翻到另一侧，几分钟前的地貌忽然不再作证。",
      hint: "方位判断正在失真。",
      stats: { bearing: -6 },
      risks: { lostRisk: 8 },
      delayed: "lost",
    },
    {
      id: "event-lakebed-glass-heat",
      terrains: ["干涸湖床"],
      weather: ["干热"],
      text: "湖床像一面粗糙的镜子，把热量从脚底推回身体。",
      hint: "白昼正在积累迟到的代价。",
      stats: { hydration: -4, stamina: -3 },
      risks: { heatInjuryRisk: 8 },
      delayed: "heat",
    },
    {
      id: "event-lakebed-false-shore",
      terrains: ["干涸湖床", "补给点幻影"],
      text: "远处出现一条暗线，像湖岸，也像一条不肯承认自己的裂缝。",
      hint: "眼睛给出希望，罗盘没有附和。",
      stats: { sanity: -3, bearing: -3 },
      risks: { mirageRisk: 8, lostRisk: 3 },
    },
    {
      id: "event-lakebed-silent-crust",
      terrains: ["干涸湖床"],
      text: "干裂纹在脚边交错，沉默得过分整齐。",
      hint: "你开始怀疑每一块平整地面。",
      stats: { sanity: -3 },
      risks: { saltCrustRisk: 5 },
    },
    {
      id: "event-sign-rust-arrow",
      terrains: ["废弃路标"],
      text: "一只锈蚀箭头还指着某个方向，但箭尖被磨掉，像不愿负责。",
      hint: "旧标识提供了方向，也提供了怀疑。",
      stats: { bearing: 5, sanity: -1 },
      risks: { lostRisk: -4 },
    },
    {
      id: "event-sign-wrong-shadow",
      terrains: ["废弃路标"],
      text: "路标的影子指向另一边，风声在铁皮里来回折返。",
      hint: "你不能确定是标识错了，还是自己错了。",
      stats: { bearing: -4, sanity: -2 },
      risks: { lostRisk: 7 },
    },
    {
      id: "event-sign-metal-tag",
      terrains: ["废弃路标", "风蚀遗址"],
      text: "铁牌背面残留一串无意义编号。你只抄下代号，没有抄下任何现实坐标。",
      hint: "记录帮助你稳定判断。",
      stats: { bearing: 6, sanity: 2 },
      risks: { lostRisk: -6 },
    },
    {
      id: "event-ruin-radio-scratch",
      terrains: ["风蚀遗址"],
      text: "无线电里掠过一段刮擦声，像有人把砂纸贴近话筒。",
      hint: "杂音没有信息，却影响了精神。",
      stats: { sanity: -4 },
      risks: { mirageRisk: 3 },
    },
    {
      id: "event-ruin-low-wall",
      terrains: ["风蚀遗址"],
      text: "残墙挡住一阵横风，墙根堆着细盐和暗色碎石。",
      hint: "短暂遮蔽让身体恢复一点秩序。",
      stats: { stamina: 4 },
      risks: { heatInjuryRisk: -3, lostRisk: -1 },
    },
    {
      id: "event-ruin-wind-cut",
      terrains: ["风蚀遗址", "风沙走廊"],
      weather: ["横风", "风沙"],
      text: "风从墙洞里切出来，像一把没有柄的刀。",
      hint: "体力损耗比预估更重。",
      stats: { stamina: -5, hydration: -2 },
      risks: { heatInjuryRisk: 3 },
    },
    {
      id: "event-phantom-tarp",
      terrains: ["补给点幻影"],
      text: "一块像篷布的暗影在远处晃动，靠近几步后只剩热浪。",
      hint: "希望被证明为空，精神受到牵连。",
      stats: { sanity: -5, bearing: -2 },
      risks: { mirageRisk: 9 },
      delayed: "mirage",
    },
    {
      id: "event-phantom-drum",
      terrains: ["补给点幻影"],
      text: "你找到一只空油桶，桶壁上全是风砂敲出的凹点。",
      hint: "它不能补给，只证明这里曾经有人经过。",
      stats: { sanity: 2, load: 2 },
      risks: { mirageRisk: -2 },
    },
    {
      id: "event-phantom-straight-pole",
      terrains: ["补给点幻影", "撤离边缘"],
      text: "一根直立的杆子在热光里忽远忽近，像撤离信号，也像陷阱。",
      hint: "目标感增强，风险也跟着靠近。",
      stats: { bearing: 2 },
      progress: 3,
      risks: { mirageRisk: 6, lostRisk: 2 },
    },
    {
      id: "event-weather-sand-wall",
      weather: ["风沙"],
      text: "风沙把世界压成一面移动的墙，墙后没有参照物。",
      hint: "方位判断正在失真。",
      stats: { bearing: -7, sanity: -2 },
      risks: { lostRisk: 9 },
      delayed: "lost",
    },
    {
      id: "event-weather-hot-blade",
      weather: ["干热"],
      text: "热从头顶落下，锋利得不像阳光。",
      hint: "热伤风险在身体里延后累积。",
      stats: { hydration: -5, stamina: -2 },
      risks: { heatInjuryRisk: 9 },
      delayed: "heat",
    },
    {
      id: "event-weather-crosswind-pack",
      weather: ["横风"],
      text: "背包被横风拽向一侧，肩带勒出迟钝的疼。",
      hint: "载重开始放大疲劳。",
      stats: { stamina: -4 },
      risks: { heatInjuryRisk: 3, lostRisk: 2 },
    },
    {
      id: "event-weather-cold-static",
      weather: ["冷夜"],
      text: "夜里无线电更清楚，也更空。白噪像贴着耳膜的盐粒。",
      hint: "冷夜没有热伤，却消耗判断。",
      stats: { sanity: -4, stamina: -2 },
      risks: { mirageRisk: 3, heatInjuryRisk: -2 },
    },
    {
      id: "event-weather-white-fog",
      weather: ["白雾"],
      text: "白雾从低处爬起，所有远近都被抹成同一种灰。",
      hint: "距离感不再可靠。",
      stats: { bearing: -5 },
      risks: { lostRisk: 7, mirageRisk: 4 },
    },
    {
      id: "event-weather-dead-quiet",
      weather: ["死静"],
      text: "没有风，没有鸟，没有回声。你第一次希望有什么东西能发出声音。",
      hint: "精神状态被空旷压低。",
      stats: { sanity: -5 },
      risks: { mirageRisk: 5 },
    },
    {
      id: "event-risk-map-overlap",
      minRisk: { lostRisk: 45 },
      text: "你把两段记录叠在一起，发现它们描述的像是同一段路。",
      hint: "迷失不是突然发生的，它先伪装成重复。",
      stats: { bearing: -6, sanity: -2 },
      risks: { lostRisk: 7 },
      delayed: "lost",
    },
    {
      id: "event-risk-headache",
      minRisk: { heatInjuryRisk: 45 },
      text: "头痛像一枚钉子钉在太阳穴，越走越深。",
      hint: "身体开始追讨前几回合的热量。",
      stats: { stamina: -6, sanity: -2 },
      risks: { heatInjuryRisk: 7 },
      delayed: "heat",
    },
    {
      id: "event-risk-crust-breath",
      minRisk: { saltCrustRisk: 45 },
      terrains: ["盐壳荒原", "干涸湖床"],
      text: "脚下盐壳发出很轻的喘息声，像空洞在调整姿势。",
      hint: "盐壳下方的危险正在靠近判定。",
      stats: { stamina: -3 },
      risks: { saltCrustRisk: 8 },
      delayed: "salt",
    },
    {
      id: "event-risk-lake-light",
      minRisk: { mirageRisk: 45 },
      text: "湖光从侧面跟上来，不再待在地平线。",
      hint: "幻觉变得主动。",
      stats: { sanity: -6, bearing: -3 },
      risks: { mirageRisk: 8 },
      delayed: "mirage",
    },
    {
      id: "event-low-water-lips",
      maxStat: { hydration: 35 },
      text: "嘴唇开裂，水壶里的晃动声听起来比实际更多。",
      hint: "饮水决策变得迟钝。",
      stats: { sanity: -3 },
      risks: { heatInjuryRisk: 5 },
    },
    {
      id: "event-low-stamina-stumble",
      maxStat: { stamina: 35 },
      text: "你绊了一下，膝盖没有立刻疼，几步之后才开始发沉。",
      hint: "疲劳正在拖慢每一次修正。",
      stats: { stamina: -4, bearing: -2 },
      risks: { saltCrustRisk: 3, heatInjuryRisk: 3 },
    },
    {
      id: "event-low-sanity-footprint",
      maxStat: { sanity: 38 },
      text: "你看见第二排脚印跟在旁边，停下时它也停下。",
      hint: "判断边缘开始松动。",
      stats: { sanity: -4 },
      risks: { mirageRisk: 6, lostRisk: 4 },
    },
    {
      id: "event-low-bearing-horizon",
      maxStat: { bearing: 35 },
      text: "地平线像缓慢转动的刻度盘，你找不到它转动前的位置。",
      hint: "方向感接近危险边界。",
      stats: { bearing: -5 },
      risks: { lostRisk: 8 },
    },
    {
      id: "event-high-load-strap",
      minStat: { load: 72 },
      text: "肩带压进衣料，装备的重量开始替地形做决定。",
      hint: "载重让每个错误更贵。",
      stats: { stamina: -5 },
      risks: { heatInjuryRisk: 4 },
    },
    {
      id: "event-progress-distant-light",
      minProgress: 72,
      text: "远处出现一点稳定的暗光，没有闪烁，也没有靠近。",
      hint: "它可能是撤离边缘，也可能只是最后一次试探。",
      stats: { sanity: 3, bearing: 2 },
      risks: { mirageRisk: 3 },
      progress: 2,
    },
    {
      id: "event-black-stone-heat",
      terrains: ["风沙走廊", "撤离边缘"],
      weather: ["干热", "死静"],
      text: "暗色碎石攒住热量，鞋底像贴着一层低烧。",
      hint: "热伤风险继续后移。",
      stats: { hydration: -3, stamina: -3 },
      risks: { heatInjuryRisk: 7 },
      delayed: "heat",
    },
  ];

  const ACTIONS = [
    {
      id: "follow-compass",
      label: "按罗盘继续前进",
      effect: "进度明显增加；水分、体力下降；方向风险可能延后。",
      priority: () => 70,
      when: () => true,
      apply(state, outcome) {
        changeProgress(state, outcome, 9);
        changeStats(state, outcome, { hydration: -6, stamina: -6, bearing: -1 });
        changeRisks(state, outcome, { lostRisk: -2, heatInjuryRisk: 2 });
        outcome.immediate.push("你按罗盘读数推进，路线在记录里变短了一截。");
        if (state.weather === "风沙" || state.weather === "白雾") {
          changeRisks(state, outcome, { lostRisk: 6 });
          queueDelayed(state, outcome, "lost", "能见度里的偏差被记下，暂时没有揭晓。");
        }
      },
    },
    {
      id: "detour-salt",
      label: "绕开盐壳裂隙",
      effect: "进度较少；降低盐壳危险；消耗体力。",
      priority: (state) =>
        ["盐壳荒原", "干涸湖床", "撤离边缘"].includes(state.terrain) ? 88 : 20,
      when: (state) =>
        ["盐壳荒原", "干涸湖床", "撤离边缘"].includes(state.terrain) ||
        state.risks.saltCrustRisk > 42,
      apply(state, outcome) {
        changeProgress(state, outcome, 5);
        changeStats(state, outcome, { hydration: -4, stamina: -7, bearing: 1 });
        changeRisks(state, outcome, { saltCrustRisk: -12, lostRisk: 2 });
        outcome.immediate.push("你绕开发灰的裂隙，少走了一段直线，多保住了一点脚下。");
      },
    },
    {
      id: "camp",
      label: "原地扎营",
      effect: "恢复体力和精神；消耗时间与水；会触发部分延迟判定。",
      priority: (state) => (state.stats.stamina < 42 || state.stats.sanity < 42 ? 92 : 55),
      when: () => true,
      apply(state, outcome) {
        state.flags.camps += 1;
        changeStats(state, outcome, { hydration: -4, stamina: 13, sanity: 7, bearing: -1 });
        changeRisks(state, outcome, { heatInjuryRisk: -3, mirageRisk: -2 });
        outcome.immediate.push("你把帐篷压得很低，让风从上方过去。时间被消耗，身体稍微回到自己手里。");
        resolveDelayed(state, outcome, "camp");
      },
    },
    {
      id: "search-marker",
      label: "搜索旧路标",
      effect: "可能恢复方位；会消耗体力和精神。",
      priority: (state) =>
        ["废弃路标", "风蚀遗址", "雅丹迷宫"].includes(state.terrain) || state.stats.bearing < 55
          ? 90
          : 42,
      when: (state) =>
        ["废弃路标", "风蚀遗址", "雅丹迷宫"].includes(state.terrain) || state.stats.bearing < 65,
      apply(state, outcome) {
        state.flags.foundMarker = true;
        changeProgress(state, outcome, 3);
        changeStats(state, outcome, { hydration: -3, stamina: -5, sanity: -1, bearing: 8 });
        changeRisks(state, outcome, { lostRisk: -9, mirageRisk: -2 });
        outcome.immediate.push("你翻看旧标识和铁片背面，只记录方向代号，不记录任何真实坐标。");
        resolveDelayed(state, outcome, "check");
      },
    },
    {
      id: "ration-water",
      label: "节约饮水",
      effect: "减少水分消耗；体力和精神承压；热伤风险可能增加。",
      priority: (state) => (state.stats.hydration < 45 ? 94 : 48),
      when: () => true,
      apply(state, outcome) {
        changeStats(state, outcome, { hydration: -1, stamina: -5, sanity: -4 });
        changeRisks(state, outcome, { heatInjuryRisk: 5, mirageRisk: 2 });
        outcome.immediate.push("你把饮水压到最低，水壶轻了一点，嘴里却像多了一层盐。");
        if (state.risks.heatInjuryRisk > 55) {
          queueDelayed(state, outcome, "heat", "节水带来的热量积累被暂时压在身体里。");
        }
      },
    },
    {
      id: "drop-load",
      label: "丢弃部分装备",
      effect: "降低载重并恢复行动效率；精神略降。",
      priority: (state) => (state.stats.load > 58 || state.stats.stamina < 45 ? 86 : 40),
      when: (state) => state.stats.load > 28,
      apply(state, outcome) {
        state.flags.drops += 1;
        changeProgress(state, outcome, 4);
        changeStats(state, outcome, { load: -14, stamina: 5, sanity: -2, hydration: -2 });
        changeRisks(state, outcome, { heatInjuryRisk: -4, lostRisk: 2 });
        outcome.immediate.push("你留下几件不再必要的装备。背包轻了，退路也轻了。");
      },
    },
    {
      id: "chase-reflection",
      label: "追踪远处反光",
      effect: "可能获得进度或线索；也可能偏离方向。",
      priority: (state) =>
        ["干涸湖床", "补给点幻影", "撤离边缘"].includes(state.terrain) ? 84 : 38,
      when: (state) =>
        ["干涸湖床", "补给点幻影", "撤离边缘"].includes(state.terrain) ||
        state.risks.mirageRisk > 38,
      apply(state, outcome) {
        state.flags.chases += 1;
        const foundTrace = Math.random() > 0.52;
        changeProgress(state, outcome, foundTrace ? 10 : 3);
        changeStats(state, outcome, { hydration: -6, stamina: -5, sanity: -6, bearing: foundTrace ? -3 : -10 });
        changeRisks(state, outcome, { mirageRisk: 13, lostRisk: foundTrace ? 3 : 9 });
        outcome.immediate.push(
          foundTrace
            ? "反光尽头是一块旧金属片，它不能指路，却证明你没有完全原地打转。"
            : "反光不断后退，你追上去时，罗盘读数已经变得陌生。"
        );
        queueDelayed(state, outcome, "mirage", "那片反光的真实代价被推迟到后面。");
      },
    },
    {
      id: "note-coordinates",
      label: "记录坐标但不显示真实坐标",
      effect: "稳定精神和方位；消耗时间；会检查部分延迟后果。",
      priority: (state) => (state.stats.bearing < 58 || state.risks.lostRisk > 45 ? 91 : 62),
      when: () => true,
      apply(state, outcome) {
        state.flags.notes += 1;
        changeProgress(state, outcome, 2);
        changeStats(state, outcome, { hydration: -3, stamina: -2, sanity: 3, bearing: 6 });
        changeRisks(state, outcome, { lostRisk: -7, mirageRisk: -3 });
        outcome.immediate.push("你用虚构代号校对记录，页面上没有任何真实坐标，只有方向关系和误差标记。");
        resolveDelayed(state, outcome, "check");
      },
    },
    {
      id: "force-march",
      label: "强行赶路",
      effect: "大幅推进；显著消耗水分体力；隐藏伤病风险累积。",
      priority: (state) => (state.turn > 8 || state.progress < state.turn * 5 ? 87 : 50),
      when: (state) => state.stats.stamina > 24 && state.stats.hydration > 18,
      apply(state, outcome) {
        state.flags.forceMarches += 1;
        changeProgress(state, outcome, 14);
        changeStats(state, outcome, { hydration: -10, stamina: -13, sanity: -2, bearing: -2 });
        changeRisks(state, outcome, { heatInjuryRisk: 12, lostRisk: 4, saltCrustRisk: 3 });
        outcome.immediate.push("你把步速推到记录之外，进度迅速增加，身体的抗议被延后处理。");
        queueDelayed(state, outcome, "heat", "强行赶路的伤病风险没有当场结算。");
      },
    },
    {
      id: "radio-check",
      label: "监听无线电杂音",
      effect: "可能稳定判断；也可能削弱精神；会揭露部分风险。",
      priority: (state) => (state.stats.sanity < 48 || state.weather === "死静" ? 82 : 36),
      when: (state) => state.stats.sanity < 70 || ["死静", "风沙", "冷夜"].includes(state.weather),
      apply(state, outcome) {
        state.flags.heardStatic = true;
        changeStats(state, outcome, { hydration: -2, stamina: -2, sanity: Math.random() > 0.45 ? 4 : -3 });
        changeRisks(state, outcome, { mirageRisk: -4, lostRisk: -2 });
        outcome.immediate.push("你监听无线电，只得到杂音。杂音没有路线价值，却让幻觉暂时退后半步。");
        resolveDelayed(state, outcome, "check");
      },
    },
  ];

  const dom = {
    homeScreen: document.getElementById("home-screen"),
    gameScreen: document.getElementById("game-screen"),
    endingScreen: document.getElementById("ending-screen"),
    startButton: document.getElementById("start-button"),
    restartButton: document.getElementById("restart-button"),
    homeButton: document.getElementById("home-button"),
    helpDialog: document.getElementById("help-dialog"),
    helpClose: document.getElementById("help-close"),
    storageSummary: document.getElementById("storage-summary"),
    turnLabel: document.getElementById("turn-label"),
    progressLabel: document.getElementById("progress-label"),
    terrainLabel: document.getElementById("terrain-label"),
    weatherLabel: document.getElementById("weather-label"),
    statGrid: document.getElementById("stat-grid"),
    warningStrip: document.getElementById("warning-strip"),
    sceneKicker: document.getElementById("scene-kicker"),
    sceneTitle: document.getElementById("scene-title"),
    sceneText: document.getElementById("scene-text"),
    outcomeText: document.getElementById("outcome-text"),
    hintText: document.getElementById("hint-text"),
    actionList: document.getElementById("action-list"),
    endingTitle: document.getElementById("ending-title"),
    endingDescription: document.getElementById("ending-description"),
    finalStats: document.getElementById("final-stats"),
    reviewList: document.getElementById("review-list"),
  };

  let state = null;

  function createInitialState() {
    return {
      screen: "home",
      turn: 1,
      progress: 0,
      terrain: TERRAINS[0].name,
      weather: "干热",
      stats: {
        hydration: 92,
        stamina: 86,
        sanity: 84,
        bearing: 78,
        load: 64,
      },
      risks: {
        lostRisk: 14,
        heatInjuryRisk: 12,
        saltCrustRisk: 10,
        mirageRisk: 8,
      },
      flags: {
        camps: 0,
        forceMarches: 0,
        chases: 0,
        notes: 0,
        drops: 0,
        foundMarker: false,
        heardStatic: false,
      },
      delayed: [],
      log: [],
      locked: false,
      gameOver: false,
      ending: null,
      lastMessage: {
        kicker: "档案开启",
        title: "无人区把声音压低",
        text: TERRAINS[0].text,
        outcome: "选择第一项行动。每一回合代表半天，风险可能不会立刻显形。",
        hint: "本作是虚构文字游戏，不显示真实路线或坐标。",
      },
    };
  }

  function startGame() {
    state = createInitialState();
    state.screen = "game";
    render();
    resetScroll();
  }

  function showHome() {
    if (!state) {
      state = createInitialState();
    }
    state.screen = "home";
    render();
    resetScroll();
  }

  function chooseAction(actionId) {
    if (!state || state.locked || state.gameOver) return;
    const action = ACTIONS.find((item) => item.id === actionId);
    if (!action || !action.when(state)) return;

    state.locked = true;
    const riskBefore = { ...state.risks };
    const statBefore = { ...state.stats };
    const progressBefore = state.progress;
    const outcome = createOutcome(action.label);

    action.apply(state, outcome);
    applyPassiveEffects(state, outcome);
    applyRandomEvent(state, outcome);
    resolveDelayed(state, outcome, "turn");
    maybeTriggerHiddenRisk(state, outcome, action.id);

    clampState(state);

    const endingId = evaluateEnding(state, outcome);
    const record = buildLogRecord(state, action, outcome, {
      riskBefore,
      statBefore,
      progressBefore,
    });
    state.log.push(record);

    if (endingId) {
      finishGame(endingId, outcome);
      state.locked = false;
      render();
      return;
    }

    state.turn += 1;
    updateEnvironment(state);
    state.lastMessage = {
      kicker: `${record.day} / ${record.terrain} / ${record.weather}`,
      title: pickSceneTitle(state),
      text: getTerrainText(state.terrain),
      outcome: record.immediate,
      hint: record.hint,
    };
    state.locked = false;
    render();
  }

  function createOutcome(actionLabel) {
    return {
      actionLabel,
      stats: {},
      risks: {},
      progress: 0,
      immediate: [],
      hints: [],
      eventText: "",
      delayedText: [],
      pendingEnding: "",
    };
  }

  function changeStats(current, outcome, deltas) {
    for (const [key, amount] of Object.entries(deltas)) {
      current.stats[key] = clamp(current.stats[key] + amount, 0, 100);
      outcome.stats[key] = (outcome.stats[key] || 0) + amount;
    }
  }

  function changeRisks(current, outcome, deltas) {
    for (const [key, amount] of Object.entries(deltas)) {
      current.risks[key] = clamp(current.risks[key] + amount, 0, 120);
      outcome.risks[key] = (outcome.risks[key] || 0) + amount;
    }
  }

  function changeProgress(current, outcome, amount) {
    current.progress = clamp(current.progress + amount, 0, 120);
    outcome.progress += amount;
  }

  function applyPassiveEffects(current, outcome) {
    const weatherEffect = PASSIVE_EFFECTS[current.weather];
    const terrainEffect = TERRAIN_EFFECTS[current.terrain];

    if (weatherEffect) {
      changeStats(current, outcome, weatherEffect.stats || {});
      changeRisks(current, outcome, weatherEffect.risks || {});
      outcome.hints.push(weatherEffect.text);
    }

    if (terrainEffect) {
      changeStats(current, outcome, terrainEffect.stats || {});
      changeRisks(current, outcome, terrainEffect.risks || {});
    }
  }

  function applyRandomEvent(current, outcome) {
    const candidates = EVENTS.filter((event) => eventMatches(event, current));
    const event = pick(candidates.length ? candidates : EVENTS);
    if (!event) return;

    if (event.stats) changeStats(current, outcome, event.stats);
    if (event.risks) changeRisks(current, outcome, event.risks);
    if (event.progress) changeProgress(current, outcome, event.progress);
    if (event.delayed) queueDelayed(current, outcome, event.delayed, "事件的后果被压到后续判定。");

    outcome.eventText = event.text;
    outcome.hints.push(event.hint);
  }

  function eventMatches(event, current) {
    if (event.terrains && !event.terrains.includes(current.terrain)) return false;
    if (event.weather && !event.weather.includes(current.weather)) return false;
    if (event.minProgress && current.progress < event.minProgress) return false;
    if (event.minRisk) {
      for (const [key, value] of Object.entries(event.minRisk)) {
        if (current.risks[key] < value) return false;
      }
    }
    if (event.maxStat) {
      for (const [key, value] of Object.entries(event.maxStat)) {
        if (current.stats[key] > value) return false;
      }
    }
    if (event.minStat) {
      for (const [key, value] of Object.entries(event.minStat)) {
        if (current.stats[key] < value) return false;
      }
    }
    return true;
  }

  function queueDelayed(current, outcome, type, publicHint) {
    const riskByType = {
      heat: "heatInjuryRisk",
      salt: "saltCrustRisk",
      mirage: "mirageRisk",
      lost: "lostRisk",
    };
    current.delayed.push({
      type,
      risk: riskByType[type],
      dueTurn: current.turn + randomInt(1, 3),
      seed: Math.random(),
    });
    outcome.hints.push(publicHint);
  }

  function resolveDelayed(current, outcome, trigger) {
    if (!current.delayed.length) return;
    const remaining = [];

    for (const item of current.delayed) {
      const due = item.dueTurn <= current.turn;
      const checked = trigger === "camp" || trigger === "check";
      if (!due && !checked) {
        remaining.push(item);
        continue;
      }

      const riskValue = current.risks[item.risk] || 0;
      const severe = riskValue >= 78;
      const triggered = due && (item.seed + riskValue / 140 > 0.78);
      const softenedByCheck = checked && !due;

      if (softenedByCheck) {
        changeRisks(current, outcome, { [item.risk]: -5 });
        outcome.delayedText.push(delayedCopy(item.type, "checked"));
        continue;
      }

      if (triggered) {
        applyDelayedHit(current, outcome, item.type, severe);
      } else {
        changeRisks(current, outcome, { [item.risk]: -2 });
        outcome.delayedText.push(delayedCopy(item.type, "near"));
      }
    }

    current.delayed = remaining;
  }

  function applyDelayedHit(current, outcome, type, severe) {
    if (type === "heat") {
      changeStats(current, outcome, { hydration: -5, stamina: severe ? -12 : -6, sanity: -2 });
      changeRisks(current, outcome, { heatInjuryRisk: severe ? 8 : 3 });
      outcome.delayedText.push(delayedCopy(type, "hit"));
      if (severe && current.risks.heatInjuryRisk > 96) outcome.pendingEnding = "heat";
    }
    if (type === "salt") {
      changeStats(current, outcome, { stamina: severe ? -14 : -6, bearing: -3 });
      changeRisks(current, outcome, { saltCrustRisk: severe ? 9 : 4 });
      outcome.delayedText.push(delayedCopy(type, "hit"));
      if (severe && current.risks.saltCrustRisk > 96) outcome.pendingEnding = "salt";
    }
    if (type === "mirage") {
      changeStats(current, outcome, { sanity: severe ? -14 : -7, bearing: -5 });
      changeRisks(current, outcome, { mirageRisk: severe ? 9 : 4, lostRisk: 3 });
      outcome.delayedText.push(delayedCopy(type, "hit"));
      if (severe && current.risks.mirageRisk > 96) outcome.pendingEnding = "mirage";
    }
    if (type === "lost") {
      changeStats(current, outcome, { bearing: severe ? -14 : -7, sanity: -3 });
      changeRisks(current, outcome, { lostRisk: severe ? 9 : 4 });
      outcome.delayedText.push(delayedCopy(type, "hit"));
      if (severe && current.risks.lostRisk > 96) outcome.pendingEnding = "lost";
    }
  }

  function delayedCopy(type, result) {
    const copy = {
      heat: {
        checked: "你提前停下检查身体，热伤风险被压低了一点。",
        near: "先前积累的热量没有爆发，只留下一阵短暂眩晕。",
        hit: "强光与节水的后果追上来，身体突然变得迟钝。",
      },
      salt: {
        checked: "你用记录避开一片可疑盐壳，延迟风险被削弱。",
        near: "盐壳轻响了一声，没有断开。",
        hit: "前几回合踩出的裂隙在脚下补上判定，地面猛地一沉。",
      },
      mirage: {
        checked: "你把反光写成疑点，幻觉退回到地平线。",
        near: "湖光闪了一下就消失，没有把你带走。",
        hit: "被推迟的反光重新出现，方向感被拖偏。",
      },
      lost: {
        checked: "你用记录校准误差，迷失风险被拉回一点。",
        near: "地图上出现重复段落，但仍能勉强解释。",
        hit: "早先的偏差忽然显形，路线整体错开了一截。",
      },
    };
    return copy[type][result];
  }

  function maybeTriggerHiddenRisk(current, outcome, actionId) {
    if (outcome.pendingEnding) return;

    if (current.risks.saltCrustRisk >= 104 && ["盐壳荒原", "干涸湖床"].includes(current.terrain)) {
      outcome.pendingEnding = "salt";
      outcome.delayedText.push("盐壳风险越过临界点，脚下的安静不再可信。");
    } else if (current.risks.heatInjuryRisk >= 108 && current.weather === "干热") {
      outcome.pendingEnding = "heat";
      outcome.delayedText.push("热伤风险越过临界点，白昼开始接管身体。");
    } else if (current.risks.mirageRisk >= 108 && actionId === "chase-reflection") {
      outcome.pendingEnding = "mirage";
      outcome.delayedText.push("反光不再是远景，而是路线本身的裂口。");
    } else if (current.risks.lostRisk >= 110) {
      outcome.pendingEnding = "lost";
      outcome.delayedText.push("迷失风险越过临界点，地图无法再解释方向。");
    }
  }

  function evaluateEnding(current, outcome) {
    if (current.stats.hydration <= 0) return "dehydration";
    if (current.stats.stamina <= 0) return "exhausted";
    if (current.stats.sanity <= 0) return "collapse";
    if (current.stats.bearing <= 0) return "lost";
    if (outcome.pendingEnding) return outcome.pendingEnding;

    if (current.progress >= 100) {
      return finalVerdict(current);
    }

    if (current.turn >= MAX_TURNS) {
      if (current.flags.camps >= 4 || current.progress < 74 || current.stats.stamina < 18) {
        return "waiting";
      }
      return current.risks.lostRisk > current.risks.mirageRisk ? "lost" : "mirage";
    }

    return "";
  }

  function finalVerdict(current) {
    if (current.risks.saltCrustRisk >= 92 && current.terrain !== "撤离边缘") return "salt";
    if (current.risks.heatInjuryRisk >= 96) return "heat";
    if (current.risks.mirageRisk >= 96) return "mirage";
    if (current.risks.lostRisk >= 96 || current.stats.bearing < 16) return "lost";

    const fragile =
      current.stats.hydration <= 22 ||
      current.stats.stamina <= 22 ||
      current.stats.sanity <= 22 ||
      current.stats.bearing <= 22 ||
      current.risks.heatInjuryRisk >= 76 ||
      current.risks.saltCrustRisk >= 76 ||
      current.risks.mirageRisk >= 76 ||
      current.risks.lostRisk >= 76;

    return fragile ? "badVictory" : "success";
  }

  function finishGame(endingId, outcome) {
    state.gameOver = true;
    state.screen = "ending";
    state.ending = ENDINGS[endingId] || ENDINGS.lost;
    state.progress = clamp(state.progress, 0, 100);
    state.lastMessage.outcome = outcome.immediate.join(" ");
    saveResult(state);
    resetScroll();
  }

  function buildLogRecord(current, action, outcome, before) {
    const statDelta = diffMap(before.statBefore, current.stats);
    const riskDelta = diffMap(before.riskBefore, current.risks);
    const progressDelta = Math.round(current.progress - before.progressBefore);
    const immediateParts = [
      outcome.immediate.join(" "),
      outcome.eventText ? `随机事件：${outcome.eventText}` : "",
      outcome.delayedText.length ? `延迟判定：${outcome.delayedText.join(" ")}` : "",
      formatVisibleDeltas(statDelta, progressDelta),
    ].filter(Boolean);

    return {
      turn: current.turn,
      day: getDayLabel(current.turn),
      terrain: current.terrain,
      weather: current.weather,
      action: action.label,
      immediate: immediateParts.join(" "),
      hint: outcome.hints.filter(Boolean).join(" "),
      riskDelta,
    };
  }

  function updateEnvironment(current) {
    const terrainIndex = Math.min(
      TERRAINS.length - 1,
      Math.floor((Math.min(current.progress, 99) / 100) * TERRAINS.length)
    );
    current.terrain = TERRAINS[terrainIndex].name;

    const weatherRoll = Math.random();
    if (current.risks.heatInjuryRisk > 70 && weatherRoll < 0.34) {
      current.weather = "干热";
    } else if (current.risks.lostRisk > 70 && weatherRoll < 0.34) {
      current.weather = "风沙";
    } else if (current.risks.mirageRisk > 70 && weatherRoll < 0.34) {
      current.weather = "死静";
    } else {
      current.weather = pick(WEATHERS);
    }
  }

  function getAvailableActions(current) {
    return ACTIONS.filter((action) => action.when(current))
      .sort((a, b) => b.priority(current) - a.priority(current))
      .slice(0, 5);
  }

  function render() {
    if (!state) state = createInitialState();
    dom.homeScreen.classList.toggle("is-active", state.screen === "home");
    dom.gameScreen.classList.toggle("is-active", state.screen === "game");
    dom.endingScreen.classList.toggle("is-active", state.screen === "ending");

    renderStorageSummary();
    if (state.screen === "game") renderGame();
    if (state.screen === "ending") renderEnding();
  }

  function renderGame() {
    dom.turnLabel.textContent = getDayLabel(state.turn);
    dom.progressLabel.textContent = `进度 ${Math.round(clamp(state.progress, 0, 100))}%`;
    dom.terrainLabel.textContent = state.terrain;
    dom.weatherLabel.textContent = state.weather;
    dom.statGrid.innerHTML = STAT_META.map(renderStat).join("");

    const warnings = getWarnings(state);
    dom.warningStrip.classList.toggle("is-quiet", warnings.length === 0);
    dom.warningStrip.textContent = warnings.length
      ? warnings.join(" ")
      : "状态记录暂未出现尖锐警告，但无人区不会因此变得安全。";

    dom.sceneKicker.textContent = state.lastMessage.kicker;
    dom.sceneTitle.textContent = state.lastMessage.title;
    dom.sceneText.textContent = state.lastMessage.text;
    dom.outcomeText.textContent = state.lastMessage.outcome;
    dom.hintText.textContent = state.lastMessage.hint;

    const actions = getAvailableActions(state);
    dom.actionList.innerHTML = "";
    for (const action of actions) {
      const button = document.createElement("button");
      button.className = "action-button";
      button.type = "button";
      button.disabled = state.locked || state.gameOver;
      button.dataset.action = action.id;
      button.innerHTML = `<strong>${escapeHtml(action.label)}</strong><span>${escapeHtml(action.effect)}</span>`;
      button.addEventListener("click", () => chooseAction(action.id));
      dom.actionList.appendChild(button);
    }
  }

  function renderStat(meta) {
    const value = Math.round(state.stats[meta.key]);
    const statusClass = value < 28 ? "is-low" : value < 55 ? "is-mid" : "";
    return `
      <div class="stat-item">
        <div class="stat-top">
          <span>${meta.label} ${meta.english}</span>
          <strong>${value}</strong>
        </div>
        <div class="bar-track" aria-label="${meta.label} ${value}%">
          <div class="bar-fill ${statusClass}" style="width: ${clamp(value, 0, 100)}%"></div>
        </div>
      </div>
    `;
  }

  function renderEnding() {
    const ending = state.ending || ENDINGS.lost;
    dom.endingTitle.textContent = ending.title;
    dom.endingDescription.textContent = ending.description;
    dom.finalStats.innerHTML = [
      ["回合", getDayLabel(state.turn)],
      ["进度", `${Math.round(state.progress)}%`],
      ["水分", Math.round(state.stats.hydration)],
      ["体力", Math.round(state.stats.stamina)],
      ["精神", Math.round(state.stats.sanity)],
      ["方位", Math.round(state.stats.bearing)],
      ["载重", Math.round(state.stats.load)],
      ["地形", state.terrain],
      ["天气", state.weather],
    ]
      .map(
        ([label, value]) => `
        <div class="final-stat">
          <span>${escapeHtml(String(label))}</span>
          <strong>${escapeHtml(String(value))}</strong>
        </div>
      `
      )
      .join("");

    dom.reviewList.innerHTML = state.log.map(renderReviewItem).join("");
  }

  function renderReviewItem(record) {
    return `
      <article class="review-item">
        <h3>${record.day}｜${escapeHtml(record.terrain)} / ${escapeHtml(record.weather)}</h3>
        <p><strong>选择：</strong>${escapeHtml(record.action)}</p>
        <p><strong>即时后果：</strong>${escapeHtml(record.immediate)}</p>
        <p><strong>当时暗示：</strong>${escapeHtml(record.hint || "无明确暗示。")}</p>
        <p class="risk-reveal">复盘揭露：${escapeHtml(formatRiskDeltas(record.riskDelta))}</p>
      </article>
    `;
  }

  function renderStorageSummary() {
    const last = readJson(STORAGE_KEYS.lastEnding);
    const best = Number(localStorageSafe("get", STORAGE_KEYS.bestProgress) || 0);
    const parts = [];
    if (Number.isFinite(best) && best > 0) parts.push(`最高进度：${Math.round(best)}%`);
    if (last?.title) parts.push(`上次结局：${last.title}（${last.progress}%）`);
    dom.storageSummary.textContent = parts.length
      ? parts.join(" / ")
      : "暂无本地记录。结局和最高进度会保存在当前浏览器。";
  }

  function getWarnings(current) {
    const warnings = [];
    if (current.weather === "风沙" || current.stats.bearing <= 36 || current.risks.lostRisk > 62) {
      warnings.push("⚠ 风沙遮蔽视线，方位判断正在失真");
    }
    if (current.stats.hydration <= 32) {
      warnings.push("⚠ 嘴唇开裂，饮水决策变得迟钝");
    }
    if (
      current.risks.saltCrustRisk > 58 &&
      ["盐壳荒原", "干涸湖床", "撤离边缘"].includes(current.terrain)
    ) {
      warnings.push("⚠ 盐壳下传来空响");
    }
    if (current.risks.heatInjuryRisk > 66 || current.stats.stamina <= 28) {
      warnings.push("⚠ 白昼的热量正在延迟结算");
    }
    if (current.risks.mirageRisk > 66 || current.stats.sanity <= 34) {
      warnings.push("⚠ 远处反光开始像在回应你");
    }
    if (current.stats.load >= 82) {
      warnings.push("⚠ 载重正在放大每一次失误");
    }
    if (current.turn >= 14 && current.progress < 78) {
      warnings.push("⚠ 剩余回合不足，原地等待会变成另一种失败");
    }
    return warnings;
  }

  function pickSceneTitle(current) {
    const titles = [
      "无人区把声音压低",
      "记录本上的墨迹变浅",
      "地平线没有给出承诺",
      "风把上一回合抹平",
      "每一步都在等待复核",
      "盐白之地继续沉默",
    ];
    if (current.progress > 82) return "撤离边缘仍在远处";
    if (current.stats.hydration < 30) return "水壶里的声音变轻";
    if (current.stats.bearing < 35) return "方向开始互相重叠";
    return pick(titles);
  }

  function getTerrainText(terrainName) {
    return TERRAINS.find((terrain) => terrain.name === terrainName)?.text || TERRAINS[0].text;
  }

  function getDayLabel(turn) {
    const day = Math.ceil(turn / 2);
    const half = turn % 2 === 1 ? "上半日" : "下半日";
    return `Day ${day} / 回合 ${turn} / ${half}`;
  }

  function formatVisibleDeltas(statDelta, progressDelta) {
    const pieces = [];
    if (progressDelta) pieces.push(`进度 ${signed(progressDelta)}`);
    for (const meta of STAT_META) {
      const value = statDelta[meta.key];
      if (value) pieces.push(`${meta.label} ${signed(value)}`);
    }
    return pieces.length ? `状态变化：${pieces.join("，")}。` : "";
  }

  function formatRiskDeltas(riskDelta) {
    const pieces = Object.entries(riskDelta)
      .filter(([, value]) => value)
      .map(([key, value]) => `${RISK_LABELS[key]} ${signed(value)}`);
    return pieces.length ? pieces.join("，") : "隐藏风险没有明显变化";
  }

  function diffMap(before, after) {
    const diff = {};
    for (const key of Object.keys(after)) {
      diff[key] = Math.round(after[key] - before[key]);
    }
    return diff;
  }

  function signed(value) {
    return value > 0 ? `+${Math.round(value)}` : `${Math.round(value)}`;
  }

  function clampState(current) {
    for (const key of Object.keys(current.stats)) {
      current.stats[key] = clamp(current.stats[key], 0, 100);
    }
    current.progress = clamp(current.progress, 0, 120);
    for (const key of Object.keys(current.risks)) {
      current.risks[key] = clamp(current.risks[key], 0, 120);
    }
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function pick(items) {
    if (!items.length) return null;
    return items[Math.floor(Math.random() * items.length)];
  }

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function escapeHtml(value) {
    return value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function saveResult(current) {
    const progress = Math.round(clamp(current.progress, 0, 100));
    const previousBest = Number(localStorageSafe("get", STORAGE_KEYS.bestProgress) || 0);
    localStorageSafe("set", STORAGE_KEYS.bestProgress, String(Math.max(previousBest || 0, progress)));
    localStorageSafe(
      "set",
      STORAGE_KEYS.lastEnding,
      JSON.stringify({
        title: current.ending.title,
        progress,
        turn: current.turn,
        at: new Date().toISOString(),
      })
    );
  }

  function readJson(key) {
    try {
      const raw = localStorageSafe("get", key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function localStorageSafe(method, key, value) {
    try {
      if (method === "get") return window.localStorage.getItem(key);
      if (method === "set") window.localStorage.setItem(key, value);
    } catch {
      return null;
    }
    return null;
  }

  function resetScroll() {
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    });
  }

  function openHelp() {
    if (typeof dom.helpDialog.showModal === "function") {
      dom.helpDialog.showModal();
    } else {
      dom.helpDialog.setAttribute("open", "open");
    }
  }

  function closeHelp() {
    if (dom.helpDialog.open && typeof dom.helpDialog.close === "function") {
      dom.helpDialog.close();
    } else {
      dom.helpDialog.removeAttribute("open");
    }
  }

  dom.startButton.addEventListener("click", startGame);
  dom.restartButton.addEventListener("click", startGame);
  dom.homeButton.addEventListener("click", showHome);
  dom.helpClose.addEventListener("click", closeHelp);
  document.querySelectorAll("[data-help-open]").forEach((button) => {
    button.addEventListener("click", openHelp);
  });
  dom.helpDialog.addEventListener("click", (event) => {
    if (event.target === dom.helpDialog) closeHelp();
  });

  state = createInitialState();
  render();
})();
