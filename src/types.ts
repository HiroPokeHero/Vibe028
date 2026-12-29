export type PositionCategory = 'FW' | 'BK';

export interface PositionInfo {
  id: number;
  code: string;
  name: string;
  category: PositionCategory;
  short: string;
  role: string;
}

export type PlayerCondition = '絶好調' | '好調' | '普通' | '不調' | '絶不調';
export type PlayerRarity = 'Common' | 'Rare' | 'SuperRare' | 'WorldClass';
export type GrowthType = '早熟' | '普通' | '大器晩成';

export type WeatherType = 'sunny' | 'rain' | 'heavy_rain' | 'windy';
export type WindDirection = 'home_to_away' | 'away_to_home' | 'cross';

export interface WeatherInfo {
  type: WeatherType;
  name: string;
  icon: string;
  windSpeed: number; // m/s
  windDirection: WindDirection;
  description: string;
  handlingPenalty: number;
  kickMultiplier: number;
  staminaMultiplier: number;
}

export interface SpecialSkill {
  id: string;
  name: string;
  category: 'FW' | 'BK' | 'COMMON';
  icon: string;
  description: string;
  effect: string;
  bonusType: 'jackal' | 'offload' | 'kick_5022' | 'tackle' | 'maul' | 'step' | 'scrum' | 'golden_boot' | 'tactician';
  cost: number;
  rarity: PlayerRarity;
}

export type PenaltyChoice = 'kick_pg' | 'kick_touch' | 'scrum' | 'tap_and_go';

export interface PlayerStats {
  speed: number;
  power: number;
  stamina: number;
  maxStamina: number;
  tackle: number;
  handling: number;
  kick: number;
  rugbyIq: number;
  mental: number;
}

export interface Player {
  id: string;
  name: string;
  number: number;
  positionId: number;
  positionCode: string;
  category: PositionCategory;
  stats: PlayerStats;
  age: number;
  growthType: GrowthType;
  rarity: PlayerRarity;
  trait: string;
  skills: string[]; // SpecialSkill IDs
  condition: PlayerCondition;
  injuryWeeks: number;
  exp: number;
  level: number;
  overall: number;
  matchesPlayed: number;
  triesScored: number;
  tacklesCount: number;
}

export interface FacilityLevel {
  level: number;
  cost: number;
  label: string;
  capacity?: number;
  ticketPrice?: number;
  expBonus?: number;
  powerBonus?: number;
  recoveryRate?: number;
  injuryResist?: number;
  merchBonus?: number;
  fanBonus?: number;
  scoutQuality?: number;
}

export interface FacilityDef {
  id: string;
  name: string;
  category: string;
  description: string;
  levels: FacilityLevel[];
}

export interface TrainingProgram {
  id: string;
  name: string;
  focus: string;
  cost: number;
  staminaCost: number;
  statsEffect: Partial<PlayerStats>;
  description: string;
}

export interface AttackStyle {
  id: string;
  name: string;
  desc: string;
  bonusFW?: number;
  bonusBK?: number;
  bonusKick?: number;
  bonusTackle?: number;
  tempo: string;
}

export interface DefenseStyle {
  id: string;
  name: string;
  desc: string;
  risk: string;
  tackleBonus?: number;
  jackalBonus?: number;
}

export interface SetPieceFocus {
  id: string;
  name: string;
  desc: string;
}

export interface TacticsData {
  attackStyles: AttackStyle[];
  defenseStyles: DefenseStyle[];
  setPieceFocus: SetPieceFocus[];
}

export interface TeamTactics {
  attackStyleId: string;
  defenseStyleId: string;
  setPieceFocusId: string;
  captainId: string;
  kickerId: string;
  starters: string[]; // 15 player IDs indexed 0..14 matching position 1..15
  bench: string[];    // up to 8 player IDs
}

export interface TournamentTeam {
  name: string;
  power: number;
  color: string;
}

export interface Tournament {
  id: string;
  name: string;
  level: number;
  rewardFunds: number;
  rewardFans: number;
  description: string;
  teams: TournamentTeam[];
}

export interface GameConfig {
  gameTitle: string;
  version: string;
  initialFunds: number;
  initialFans: number;
  positions: PositionInfo[];
  facilities: FacilityDef[];
  trainingPrograms: TrainingProgram[];
  tactics: TacticsData;
  tournaments: Tournament[];
}

export interface MatchHistoryItem {
  id: string;
  dateStr: string;
  tournamentName: string;
  opponentName: string;
  homeScore: number;
  awayScore: number;
  result: 'win' | 'draw' | 'loss';
  momPlayerName?: string;
  revenue: number;
  fanChange: number;
}

export interface MatchCommentaryItem {
  id: string;
  minute: number;
  text: string;
  type: 'try' | 'kick' | 'scrum' | 'lineout' | 'tackle' | 'turnover' | 'card' | 'normal';
}

export interface MatchEvent {
  minute: number;
  description: string;
  type: 'try' | 'conversion' | 'penalty' | 'turnover' | 'tackle' | 'scrum' | 'lineout';
  team: 'home' | 'away';
  playerName?: string;
  pointsAdded?: number;
}

export interface SelectionTeam {
  name: string;
  shortName: string;
  starters: string[]; // 15 player IDs (either club players or guest stars)
  guestStars: Player[]; // available special guest players
}

export interface MatchState {
  isActive: boolean;
  isFinished: boolean;
  minute: number;
  maxMinute: number;
  homeScore: number;
  awayScore: number;
  homeTries: number;
  awayTries: number;
  homeConversions: number;
  awayConversions: number;
  homePenaltyGoals: number;
  awayPenaltyGoals: number;
  ballX: number; // 0 (home in-goal) to 100 (away in-goal)
  ballY: number; // 0 (top touchline) to 100 (bottom touchline)
  possession: 'home' | 'away';
  currentPhase: number;
  phaseType: 'scrum' | 'ruck' | 'lineout' | 'pass' | 'breakaway' | 'tackle' | 'try' | 'kick' | 'turnover';
  homeMomentum: number; // 0 to 100
  commentaries: MatchCommentaryItem[];
  weather: WeatherInfo;
  pendingPenaltyChoice?: {
    team: 'home' | 'away';
    distanceMeters: number;
    pgSuccessRate: number;
  };
  activeSkillTrigger?: {
    playerName: string;
    skillName: string;
    icon: string;
    text: string;
  };
  stats: {
    possessionHome: number;
    possessionAway: number;
    territoryHome: number;
    tacklesHome: number;
    tacklesAway: number;
    scrumWonHome: number;
    scrumWonAway: number;
  };
  highlightText: string;
}

export interface ClubState {
  teamName: string;
  primaryColor: string;
  secondaryColor: string;
  year: number;
  month: number;
  week: number;
  funds: number;
  fans: number;
  facilityLevels: Record<string, number>;
  players: Player[];
  tactics: TeamTactics;
  currentTournamentIndex: number;
  currentMatchIndex: number;
  history: MatchHistoryItem[];
  trophies: string[];
  selectionTeam?: SelectionTeam;
  penaltyStrategy?: 'ask' | 'pg' | 'touch' | 'scrum';
  lastTrainingLog?: string;
}
