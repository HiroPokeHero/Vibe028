import { Player, PlayerCondition, PlayerRarity, PositionCategory, PlayerStats, GrowthType } from '../types';

const LAST_NAMES = [
  '佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤',
  '吉田', '山田', '佐々木', '山口', '松本', '井上', '木村', '林', '斎藤', '清水',
  '山崎', '池田', '橋本', '阿部', '石川', '山下', '中島', '石井', '小川', '前田',
  '岡田', '長谷川', '藤田', '後藤', '近藤', '村上', '遠藤', '青木', '坂本', '斉藤',
  'リーチ', 'ヴァル', 'トゥポウ', 'ガンター', 'マキシ', 'ディラン', 'サベア', 'スミス'
];

const FIRST_NAMES = [
  '翔太', '大輔', '健太', '拓也', '直樹', '康平', '亮太', '航平', '剛', '勇気',
  '達也', '和也', '慎太郎', '俊介', '裕樹', '圭佑', '隆', '大地', '颯太', '雄大',
  '蓮', '大和', '悠斗', '陽翔', '湊', '樹', '朝陽', '健吾', '亮平', '真一',
  'マイケル', 'ピーター', 'ジョン', 'アーディ', 'ボーデン', 'チェスリン', 'クワッガ'
];

const FW_TRAITS = [
  'スクラムの重戦車', 'ジャッカルマスター', '不屈のタックラー', '空中戦の覇者',
  'モールの核弾頭', '泥臭い仕事人', 'ハイタワーロック', '密集の破壊王'
];

const BK_TRAITS = [
  '韋駄天スプリンター', 'マジックパサー', '黄金の右足 (高精度キック)', 'ステップの魔術師',
  '神速の球出し', '鉄壁のラストライン', 'ラインブレイカー', 'カウンターの鬼'
];

export function calculateOverall(stats: PlayerStats, category: PositionCategory): number {
  if (category === 'FW') {
    return Math.round(
      stats.power * 0.25 +
      stats.tackle * 0.25 +
      stats.stamina * 0.20 +
      stats.rugbyIq * 0.15 +
      stats.handling * 0.10 +
      stats.speed * 0.05
    );
  } else {
    return Math.round(
      stats.speed * 0.25 +
      stats.handling * 0.20 +
      stats.kick * 0.20 +
      stats.rugbyIq * 0.15 +
      stats.tackle * 0.10 +
      stats.stamina * 0.10
    );
  }
}

export function generatePlayer(
  positionId: number,
  rarity: PlayerRarity = 'Common',
  age?: number
): Player {
  const isFw = positionId <= 8;
  const category: PositionCategory = isFw ? 'FW' : 'BK';
  
  const lastName = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
  const firstName = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
  const name = `${lastName} ${firstName}`;

  const posCodes = [
    '', 'PR1', 'HO', 'PR2', 'LO1', 'LO2', 'FL1', 'FL2', 'No8',
    'SH', 'SO', 'WTB1', 'CTB1', 'CTB2', 'WTB2', 'FB'
  ];

  // Base range depending on rarity
  let baseMin = 40;
  let baseMax = 55;
  if (rarity === 'Rare') {
    baseMin = 55;
    baseMax = 68;
  } else if (rarity === 'SuperRare') {
    baseMin = 68;
    baseMax = 82;
  } else if (rarity === 'WorldClass') {
    baseMin = 82;
    baseMax = 95;
  }

  const randStat = (bonus = 0) => Math.min(99, Math.max(30, Math.floor(baseMin + Math.random() * (baseMax - baseMin) + bonus)));

  let stats: PlayerStats;

  if (isFw) {
    stats = {
      power: randStat(8),
      tackle: randStat(6),
      stamina: randStat(4),
      maxStamina: 100,
      rugbyIq: randStat(0),
      handling: randStat(-5),
      speed: randStat(-8),
      kick: randStat(-15),
      mental: randStat(2)
    };
  } else {
    stats = {
      speed: randStat(8),
      handling: randStat(6),
      kick: positionId === 10 || positionId === 15 ? randStat(10) : randStat(-2),
      rugbyIq: positionId === 9 || positionId === 10 ? randStat(8) : randStat(2),
      tackle: randStat(-2),
      stamina: randStat(4),
      maxStamina: 100,
      power: randStat(-6),
      mental: randStat(2)
    };
  }

  const conditions: PlayerCondition[] = ['好調', '普通', '好調', '絶好調', '普通'];
  const growthTypes: GrowthType[] = ['普通', '普通', '早熟', '大器晩成'];
  const traitsPool = isFw ? FW_TRAITS : BK_TRAITS;
  const trait = traitsPool[Math.floor(Math.random() * traitsPool.length)];

  // Assign special skills based on position and rarity
  const skills: string[] = [];
  if (isFw) {
    if (positionId === 1 || positionId === 3) skills.push('heavy_tank_scrum');
    else if (positionId === 6 || positionId === 7) skills.push('jackal_master');
    else if (positionId === 2 || positionId === 4 || positionId === 5) skills.push('maul_engine');
    else if (positionId === 8) skills.push('chop_tackle');
  } else {
    if (positionId === 10 || positionId === 15) skills.push('golden_boot');
    else if (positionId === 11 || positionId === 14) skills.push('goose_step');
    else if (positionId === 9) skills.push('offload_magic');
    else if (positionId === 12 || positionId === 13) skills.push('chop_tackle');
  }
  if (rarity === 'SuperRare' || rarity === 'WorldClass') {
    if (!skills.includes('offload_magic')) skills.push('offload_magic');
    if (rarity === 'WorldClass') {
      skills.push(isFw ? 'jackal_master' : 'kick_5022_sniper');
    }
  }

  const playerAge = age || (18 + Math.floor(Math.random() * 8));

  const overall = calculateOverall(stats, category);

  return {
    id: 'p_' + Math.random().toString(36).substring(2, 9),
    name,
    number: positionId,
    positionId,
    positionCode: posCodes[positionId] || 'RES',
    category,
    stats,
    age: playerAge,
    growthType: growthTypes[Math.floor(Math.random() * growthTypes.length)],
    rarity,
    trait,
    skills,
    condition: conditions[Math.floor(Math.random() * conditions.length)],
    injuryWeeks: 0,
    exp: 0,
    level: 1,
    overall,
    matchesPlayed: 0,
    triesScored: 0,
    tacklesCount: 0
  };
}

export function generateInitialSquad(): Player[] {
  const squad: Player[] = [];
  // 15 starters for positions 1 through 15
  for (let pos = 1; pos <= 15; pos++) {
    const rarity: PlayerRarity = pos === 8 || pos === 10 ? 'Rare' : 'Common';
    squad.push(generatePlayer(pos, rarity));
  }
  // 7 bench/substitutes (FW: 16, 17, 18, 19; BK: 20, 21, 22)
  const benchPositions = [1, 2, 4, 7, 9, 10, 12];
  for (let i = 0; i < benchPositions.length; i++) {
    const p = generatePlayer(benchPositions[i], 'Common');
    p.number = 16 + i;
    squad.push(p);
  }
  return squad;
}
