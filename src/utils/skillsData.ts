import { SpecialSkill, WeatherInfo, WeatherType, WindDirection } from '../types';

export const SPECIAL_SKILLS: SpecialSkill[] = [
  {
    id: 'jackal_master',
    name: 'ジャッカルの鬼',
    category: 'FW',
    icon: 'Shield',
    description: 'ラックの密集で超人的な体幹と嗅覚でボールへ手を突っ込み、ノットリリースザボールの反則を奪い取る。',
    effect: 'ラックでのターンオーバー＆ペナルティ奪取率 +35%',
    bonusType: 'jackal',
    cost: 1500000,
    rarity: 'SuperRare'
  },
  {
    id: 'heavy_tank_scrum',
    name: 'スクラムの重戦車',
    category: 'FW',
    icon: 'Flame',
    description: 'スクラムで相手パックを力強く粉砕し、コラプシング反則や押し込みトライの起点を作る。',
    effect: 'スクラム押し込み勝率 +30%、相手反則誘発率 +25%',
    bonusType: 'scrum',
    cost: 1200000,
    rarity: 'Rare'
  },
  {
    id: 'maul_engine',
    name: 'モール・デストロイヤー',
    category: 'FW',
    icon: 'Users',
    description: '敵陣22mラインアウトから結束したドライブモールを先頭で牽引し、そのままインゴールへ押し込む。',
    effect: 'ラインアウトモールからのトライ成功率 +30%',
    bonusType: 'maul',
    cost: 1300000,
    rarity: 'Rare'
  },
  {
    id: 'chop_tackle',
    name: '断頭台チョップタックル',
    category: 'FW',
    icon: 'Zap',
    description: '相手大型ランナーの足首に刺さる低く鋭いタックルで、前進を完全にシャットアウトする。',
    effect: 'タックル成功率 +25%、相手ノックオン誘発率 +15%',
    bonusType: 'tackle',
    cost: 1000000,
    rarity: 'Rare'
  },
  {
    id: 'offload_magic',
    name: '神の手オフロード',
    category: 'COMMON',
    icon: 'Sparkles',
    description: 'タックルに捕まりながらも片手で空中の味方へ吸い付くようなパスを放ち、連続攻撃を途絶えさせない。',
    effect: 'コンタクト時のオフロードパス成功率 +35%、トライチャンス激増',
    bonusType: 'offload',
    cost: 2000000,
    rarity: 'SuperRare'
  },
  {
    id: 'goose_step',
    name: '電光石火グースステップ',
    category: 'BK',
    icon: 'Flame',
    description: '一瞬空中でストップモーションをかける変則ステップで相手タックラーのタイミングを狂わせ独走。',
    effect: '1対1でのラインブレイク率 +40%、単独トライ確率UP',
    bonusType: 'step',
    cost: 1800000,
    rarity: 'SuperRare'
  },
  {
    id: 'kick_5022_sniper',
    name: '50:22 スナイパー',
    category: 'BK',
    icon: 'Target',
    description: '自陣から蹴ったキックをバウンドさせて敵陣22m内のタッチへ送り出し、自軍ラインアウトを獲得する。',
    effect: 'キックからの自軍ラインアウト獲得（50:22）確率UP',
    bonusType: 'kick_5022',
    cost: 2500000,
    rarity: 'WorldClass'
  },
  {
    id: 'golden_boot',
    name: '黄金の右足 (プレースキック神)',
    category: 'BK',
    icon: 'Award',
    description: '強風や50m級のロングレンジでも狂わない正確無比なキックフォームで得点を量産する。',
    effect: 'PG・コンバージョンキック成功率 +25%（強風悪天候耐性）',
    bonusType: 'golden_boot',
    cost: 2200000,
    rarity: 'WorldClass'
  },
  {
    id: 'master_tactician',
    name: 'ピッチ上の名将',
    category: 'COMMON',
    icon: 'Brain',
    description: '試合展開と風向きを完璧に把握し、味方全員のポジショニングを最適化する。',
    effect: 'チーム全体の判断ミス・反則率 -30%、チーム戦力 +5相当',
    bonusType: 'tactician',
    cost: 3000000,
    rarity: 'WorldClass'
  }
];

export function getSkillById(id: string): SpecialSkill | undefined {
  return SPECIAL_SKILLS.find(s => s.id === id);
}

// Weather generator
export function generateRandomWeather(): WeatherInfo {
  const roll = Math.random();
  let type: WeatherType = 'sunny';
  let windSpeed = Math.floor(Math.random() * 5) + 1;
  const directions: WindDirection[] = ['home_to_away', 'away_to_home', 'cross'];
  const windDirection = directions[Math.floor(Math.random() * directions.length)];

  if (roll < 0.45) {
    type = 'sunny';
    return {
      type,
      name: '晴天 (絶好のラグビー日和)',
      icon: '☀️',
      windSpeed,
      windDirection,
      description: 'グラウンド状態は最高。ワイドな展開や高速ランニングラグビーに最適です。',
      handlingPenalty: 0,
      kickMultiplier: 1.0,
      staminaMultiplier: 1.0
    };
  } else if (roll < 0.70) {
    type = 'rain';
    windSpeed = Math.floor(Math.random() * 6) + 3;
    return {
      type,
      name: '雨天 (スリッピーなピッチ)',
      icon: '🌧️',
      windSpeed,
      windDirection,
      description: 'ボールが滑りやすくノックオンが増加。FWの近場突進（ピック＆ゴー）とスクラムが鍵を握ります。',
      handlingPenalty: 12,
      kickMultiplier: 0.9,
      staminaMultiplier: 1.15
    };
  } else if (roll < 0.85) {
    type = 'windy';
    windSpeed = Math.floor(Math.random() * 8) + 7;
    return {
      type,
      name: '突風・強風 (風のいたずら)',
      icon: '💨',
      windSpeed,
      windDirection,
      description: `風速${windSpeed}m/sの強風。${windDirection === 'home_to_away' ? '追い風（キック飛距離激増・PG有利）' : windDirection === 'away_to_home' ? '向かい風（キックが押し戻される）' : '横風（キックが曲がりやすい）'}です。`,
      handlingPenalty: 5,
      kickMultiplier: windDirection === 'home_to_away' ? 1.25 : 0.75,
      staminaMultiplier: 1.1
    };
  } else {
    type = 'heavy_rain';
    windSpeed = Math.floor(Math.random() * 7) + 5;
    return {
      type,
      name: '豪雨＆泥濘グラウンド',
      icon: '⛈️',
      windSpeed,
      windDirection,
      description: '足元がぬかるみ激しい肉弾戦に。スタミナ消費が激増し、ハンドリングミスが多発します。',
      handlingPenalty: 22,
      kickMultiplier: 0.8,
      staminaMultiplier: 1.3
    };
  }
}
