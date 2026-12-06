// Auto-generated catalog of battle FX sprite sheets in /public/assets/vfx/
import { AttackElement } from '../types/digimon';
import { AttackVisualSpec } from './battleTechniques';
import { getPhysicalVfxForSpecies } from './physicalVfxProfiles';

export interface SpriteVfxSheetMeta {
  file: string;
  width: number;
  height: number;
  cols: number;
  rows: number;
  frames: number;
}

export interface BattleVfxSheetBundle {
  start?: SpriteVfxSheetMeta;
  projectile?: SpriteVfxSheetMeta;
  hit: SpriteVfxSheetMeta;
  tintFilter?: string;
  glowHex?: string;
}

export const VFX_SHEETS: Record<string, SpriteVfxSheetMeta> = {
  "Exveemon_Attack_Projectile.webp": {
    "file": "Exveemon_Attack_Projectile.webp",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Exveemon_Attack_Projectile_2.webp": {
    "file": "Exveemon_Attack_Projectile_2.webp",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Agumon_Attack_Projectile.webp": {
    "file": "Fx_Agumon_Attack_Projectile.webp",
    "width": 240,
    "height": 240,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Agumon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Agumon_Attack_Projectile_Hit.webp",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Akatorimon_Attack_Projectile.webp": {
    "file": "Fx_Akatorimon_Attack_Projectile.webp",
    "width": 100,
    "height": 50,
    "cols": 2,
    "rows": 1,
    "frames": 2
  },
  "Fx_Akatorimon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Akatorimon_Attack_Projectile_Hit.webp",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Alphamon_Attack_Hit.webp": {
    "file": "Fx_Alphamon_Attack_Hit.webp",
    "width": 570,
    "height": 570,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Andromon_Attack_Projceile.webp": {
    "file": "Fx_Andromon_Attack_Projceile.webp",
    "width": 200,
    "height": 200,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Andromon_Attack_Projceile_Hit.webp": {
    "file": "Fx_Andromon_Attack_Projceile_Hit.webp",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Angelmon_Attack_Hit.webp": {
    "file": "Fx_Angelmon_Attack_Hit.webp",
    "width": 390,
    "height": 260,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Angelwomon_Attack_Projectile.webp": {
    "file": "Fx_Angelwomon_Attack_Projectile.webp",
    "width": 390,
    "height": 130,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Angelwomon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Angelwomon_Attack_Projectile_Hit.webp",
    "width": 390,
    "height": 260,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Ankylomon_Attack_Hit.webp": {
    "file": "Fx_Ankylomon_Attack_Hit.webp",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Aquilamon_Attack_Projectile.webp": {
    "file": "Fx_Aquilamon_Attack_Projectile.webp",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Aquilamon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Aquilamon_Attack_Projectile_Hit.webp",
    "width": 60,
    "height": 60,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Armageddemon_Attack_Projectile.webp": {
    "file": "Fx_Armageddemon_Attack_Projectile.webp",
    "width": 65,
    "height": 66,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Armageddemon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Armageddemon_Attack_Projectile_Hit.webp",
    "width": 540,
    "height": 540,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Bakemon_Attack_Projectile.webp": {
    "file": "Fx_Bakemon_Attack_Projectile.webp",
    "width": 120,
    "height": 120,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Battle_Hit_A_Blue.webp": {
    "file": "Fx_Battle_Hit_A_Blue.webp",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Hit_A_Dark.webp": {
    "file": "Fx_Battle_Hit_A_Dark.webp",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Hit_A_Normal.webp": {
    "file": "Fx_Battle_Hit_A_Normal.webp",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Slash_A_Blue.webp": {
    "file": "Fx_Battle_Slash_A_Blue.webp",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Slash_A_Dark.webp": {
    "file": "Fx_Battle_Slash_A_Dark.webp",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Slash_A_Green.webp": {
    "file": "Fx_Battle_Slash_A_Green.webp",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Slash_A_Normal.webp": {
    "file": "Fx_Battle_Slash_A_Normal.webp",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Thrust_A_Blue.webp": {
    "file": "Fx_Battle_Thrust_A_Blue.webp",
    "width": 330,
    "height": 220,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Thrust_A_Dark.webp": {
    "file": "Fx_Battle_Thrust_A_Dark.webp",
    "width": 330,
    "height": 220,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Thrust_A_Normal.webp": {
    "file": "Fx_Battle_Thrust_A_Normal.webp",
    "width": 330,
    "height": 220,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Wave_Box.webp": {
    "file": "Fx_Battle_Wave_Box.webp",
    "width": 38,
    "height": 38,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Battle_Wave_Line.webp": {
    "file": "Fx_Battle_Wave_Line.webp",
    "width": 191,
    "height": 19,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Battle_Wave_Wall.webp": {
    "file": "Fx_Battle_Wave_Wall.webp",
    "width": 256,
    "height": 256,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Birdramon_Attack_Projectile.webp": {
    "file": "Fx_Birdramon_Attack_Projectile.webp",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Birdramon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Birdramon_Attack_Projectile_Hit.webp",
    "width": 520,
    "height": 390,
    "cols": 4,
    "rows": 3,
    "frames": 10
  },
  "Fx_Biyomon_Attack_Projectile.webp": {
    "file": "Fx_Biyomon_Attack_Projectile.webp",
    "width": 180,
    "height": 60,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Biyomon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Biyomon_Attack_Projectile_Hit.webp",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_BlueMeramon_Attack_Projectile.webp": {
    "file": "Fx_BlueMeramon_Attack_Projectile.webp",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_BlueMeramon_Attack_Projectile_Hit.webp": {
    "file": "Fx_BlueMeramon_Attack_Projectile_Hit.webp",
    "width": 450,
    "height": 300,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_BryweLudramon_Attack_Projectile.webp": {
    "file": "Fx_BryweLudramon_Attack_Projectile.webp",
    "width": 360,
    "height": 120,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_BryweLudramon_Attack_Projectile_Hit.webp": {
    "file": "Fx_BryweLudramon_Attack_Projectile_Hit.webp",
    "width": 630,
    "height": 420,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Budmon_Attack_Projectile.webp": {
    "file": "Fx_Budmon_Attack_Projectile.webp",
    "width": 24,
    "height": 24,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Budmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Budmon_Attack_Projectile_Hit.webp",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Bukamon_Attack_Hit.webp": {
    "file": "Fx_Bukamon_Attack_Hit.webp",
    "width": 150,
    "height": 210,
    "cols": 2,
    "rows": 3,
    "frames": 5
  },
  "Fx_Bukamon_Attack_Projectile.webp": {
    "file": "Fx_Bukamon_Attack_Projectile.webp",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Candlemon_Attack_Hit.webp": {
    "file": "Fx_Candlemon_Attack_Hit.webp",
    "width": 180,
    "height": 120,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Candlemon_Projectile.webp": {
    "file": "Fx_Candlemon_Projectile.webp",
    "width": 210,
    "height": 70,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Cherrymon_Attack_Projectile.webp": {
    "file": "Fx_Cherrymon_Attack_Projectile.webp",
    "width": 140,
    "height": 140,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Chibomon_Attack_Projectile.webp": {
    "file": "Fx_Chibomon_Attack_Projectile.webp",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Chibomon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Chibomon_Attack_Projectile_Hit.webp",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Choromon_Attack_Projectile.webp": {
    "file": "Fx_Choromon_Attack_Projectile.webp",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Choromon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Choromon_Attack_Projectile_Hit.webp",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Common_Buff_Attack_Fast.webp": {
    "file": "Fx_Common_Buff_Attack_Fast.webp",
    "width": 480,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Common_Buff_Attack_Slow_0.webp": {
    "file": "Fx_Common_Buff_Attack_Slow_0.webp",
    "width": 111,
    "height": 50,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Attack_Slow_1.webp": {
    "file": "Fx_Common_Buff_Attack_Slow_1.webp",
    "width": 90,
    "height": 90,
    "cols": 1,
    "rows": 2,
    "frames": 2
  },
  "Fx_Common_Buff_Skill_Cool_Fast_0.webp": {
    "file": "Fx_Common_Buff_Skill_Cool_Fast_0.webp",
    "width": 96,
    "height": 120,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Common_Buff_Skill_Cool_Fast_1.webp": {
    "file": "Fx_Common_Buff_Skill_Cool_Fast_1.webp",
    "width": 64,
    "height": 64,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Skill_Cool_Fast_2.webp": {
    "file": "Fx_Common_Buff_Skill_Cool_Fast_2.webp",
    "width": 64,
    "height": 64,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Skill_Cool_Fast_3.webp": {
    "file": "Fx_Common_Buff_Skill_Cool_Fast_3.webp",
    "width": 109,
    "height": 131,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Skill_Cool_Slow_1.webp": {
    "file": "Fx_Common_Buff_Skill_Cool_Slow_1.webp",
    "width": 64,
    "height": 64,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Skill_Cool_Slow_2.webp": {
    "file": "Fx_Common_Buff_Skill_Cool_Slow_2.webp",
    "width": 64,
    "height": 64,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Skill_Cool_Slow_3.webp": {
    "file": "Fx_Common_Buff_Skill_Cool_Slow_3.webp",
    "width": 109,
    "height": 131,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Skill_Cool_Slow_5.webp": {
    "file": "Fx_Common_Buff_Skill_Cool_Slow_5.webp",
    "width": 120,
    "height": 40,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Common_Curtain.webp": {
    "file": "Fx_Common_Curtain.webp",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Damage_Cut_2.webp": {
    "file": "Fx_Common_Damage_Cut_2.webp",
    "width": 95,
    "height": 87,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_DotDamage_Fire.webp": {
    "file": "Fx_Common_DotDamage_Fire.webp",
    "width": 240,
    "height": 220,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Common_DotDamage_Fire_Fog.webp": {
    "file": "Fx_Common_DotDamage_Fire_Fog.webp",
    "width": 100,
    "height": 100,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_DotDamage_Freeze.webp": {
    "file": "Fx_Common_DotDamage_Freeze.webp",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Common_DotDamage_Freeze_Fog.webp": {
    "file": "Fx_Common_DotDamage_Freeze_Fog.webp",
    "width": 86,
    "height": 93,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_DotDamage_Normal.webp": {
    "file": "Fx_Common_DotDamage_Normal.webp",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Common_FxLine.webp": {
    "file": "Fx_Common_FxLine.webp",
    "width": 64,
    "height": 64,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_0.webp": {
    "file": "Fx_Common_Heal_0.webp",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_1.webp": {
    "file": "Fx_Common_Heal_1.webp",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_2.webp": {
    "file": "Fx_Common_Heal_2.webp",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_3.webp": {
    "file": "Fx_Common_Heal_3.webp",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_Loop_0.webp": {
    "file": "Fx_Common_Heal_Loop_0.webp",
    "width": 160,
    "height": 160,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_Loop_1.webp": {
    "file": "Fx_Common_Heal_Loop_1.webp",
    "width": 160,
    "height": 160,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_Loop_2.webp": {
    "file": "Fx_Common_Heal_Loop_2.webp",
    "width": 26,
    "height": 25,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_Loop_3.webp": {
    "file": "Fx_Common_Heal_Loop_3.webp",
    "width": 25,
    "height": 25,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_Loop_4.webp": {
    "file": "Fx_Common_Heal_Loop_4.webp",
    "width": 64,
    "height": 64,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Invincible.webp": {
    "file": "Fx_Common_Invincible.webp",
    "width": 135,
    "height": 135,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Common_Shield.webp": {
    "file": "Fx_Common_Shield.webp",
    "width": 90,
    "height": 90,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Common_Stun.webp": {
    "file": "Fx_Common_Stun.webp",
    "width": 85,
    "height": 150,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Cupimon_Attack_Projectile.webp": {
    "file": "Fx_Cupimon_Attack_Projectile.webp",
    "width": 50,
    "height": 50,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Cupimon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Cupimon_Attack_Projectile_Hit.webp",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Damage_Cut_0.webp": {
    "file": "Fx_Damage_Cut_0.webp",
    "width": 100,
    "height": 100,
    "cols": 1,
    "rows": 2,
    "frames": 2
  },
  "Fx_Damage_Cut_1.webp": {
    "file": "Fx_Damage_Cut_1.webp",
    "width": 100,
    "height": 100,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Data.webp": {
    "file": "Fx_Data.webp",
    "width": 54,
    "height": 54,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Datamon_Attack_Projectile.webp": {
    "file": "Fx_Datamon_Attack_Projectile.webp",
    "width": 128,
    "height": 128,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_DemiMeramon_Attack_Projectile.webp": {
    "file": "Fx_DemiMeramon_Attack_Projectile.webp",
    "width": 60,
    "height": 30,
    "cols": 2,
    "rows": 1,
    "frames": 2
  },
  "Fx_Diablomon_Attack_Projectile.webp": {
    "file": "Fx_Diablomon_Attack_Projectile.webp",
    "width": 210,
    "height": 70,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Diablomon_Attack_Projectile_2.webp": {
    "file": "Fx_Diablomon_Attack_Projectile_2.webp",
    "width": 70,
    "height": 70,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Digitamamon_Attack_Projectile_A.webp": {
    "file": "Fx_Digitamamon_Attack_Projectile_A.webp",
    "width": 130,
    "height": 130,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Digitamamon_Attack_Projectile_B.webp": {
    "file": "Fx_Digitamamon_Attack_Projectile_B.webp",
    "width": 150,
    "height": 150,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Digitamamon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Digitamamon_Attack_Projectile_Hit.webp",
    "width": 240,
    "height": 240,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Digmon_attack_Projceile.webp": {
    "file": "Fx_Digmon_attack_Projceile.webp",
    "width": 150,
    "height": 50,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Digmon_attack_Projceile_Hit.webp": {
    "file": "Fx_Digmon_attack_Projceile_Hit.webp",
    "width": 160,
    "height": 160,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Dinobeemon_Attack_Hit.webp": {
    "file": "Fx_Dinobeemon_Attack_Hit.webp",
    "width": 390,
    "height": 260,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Divermon_Attack_Projectile.webp": {
    "file": "Fx_Divermon_Attack_Projectile.webp",
    "width": 200,
    "height": 200,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Dokugumon_Attack_Hit.webp": {
    "file": "Fx_Dokugumon_Attack_Hit.webp",
    "width": 83,
    "height": 86,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Dracmon_Attack_Projectile.webp": {
    "file": "Fx_Dracmon_Attack_Projectile.webp",
    "width": 210,
    "height": 70,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Dracmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Dracmon_Attack_Projectile_Hit.webp",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Duramon_Attack_Hit.webp": {
    "file": "Fx_Duramon_Attack_Hit.webp",
    "width": 540,
    "height": 360,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Durandamon_Attack_Hit.webp": {
    "file": "Fx_Durandamon_Attack_Hit.webp",
    "width": 390,
    "height": 260,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Espimon_Attack_Projectile.webp": {
    "file": "Fx_Espimon_Attack_Projectile.webp",
    "width": 160,
    "height": 160,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Espimon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Espimon_Attack_Projectile_Hit.webp",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Etemon_Attack_Projectile.webp": {
    "file": "Fx_Etemon_Attack_Projectile.webp",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Flamedramon_attack_Projceile.webp": {
    "file": "Fx_Flamedramon_attack_Projceile.webp",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Flamedramon_attack_Projceile_Hit.webp": {
    "file": "Fx_Flamedramon_attack_Projceile_Hit.webp",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Flarelizamon_Attack_Hit.webp": {
    "file": "Fx_Flarelizamon_Attack_Hit.webp",
    "width": 250,
    "height": 300,
    "cols": 5,
    "rows": 1,
    "frames": 5
  },
  "Fx_Flymon_Attack_Projectile.webp": {
    "file": "Fx_Flymon_Attack_Projectile.webp",
    "width": 180,
    "height": 60,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Frigimon_Attack_Hit.webp": {
    "file": "Fx_Frigimon_Attack_Hit.webp",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Fumamon_Attack_Hit.webp": {
    "file": "Fx_Fumamon_Attack_Hit.webp",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Gabumon_Attack_Hit.webp": {
    "file": "Fx_Gabumon_Attack_Hit.webp",
    "width": 570,
    "height": 570,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Gallantmon_Attack_Projectile_1.webp": {
    "file": "Fx_Gallantmon_Attack_Projectile_1.webp",
    "width": 140,
    "height": 140,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Gallantmon_Attack_Projectile_2.webp": {
    "file": "Fx_Gallantmon_Attack_Projectile_2.webp",
    "width": 140,
    "height": 140,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Gallantmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Gallantmon_Attack_Projectile_Hit.webp",
    "width": 540,
    "height": 360,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Gargomon_Attack_Hit.webp": {
    "file": "Fx_Gargomon_Attack_Hit.webp",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Garudamon_Attack_Projectile.webp": {
    "file": "Fx_Garudamon_Attack_Projectile.webp",
    "width": 320,
    "height": 320,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Garudamon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Garudamon_Attack_Projectile_Hit.webp",
    "width": 600,
    "height": 600,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Garurumon_Attack_Hit.webp": {
    "file": "Fx_Garurumon_Attack_Hit.webp",
    "width": 420,
    "height": 420,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Gatomon_Attack_Hit.webp": {
    "file": "Fx_Gatomon_Attack_Hit.webp",
    "width": 110,
    "height": 110,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Gekomon_Attack_Hit.webp": {
    "file": "Fx_Gekomon_Attack_Hit.webp",
    "width": 304,
    "height": 152,
    "cols": 4,
    "rows": 2,
    "frames": 7
  },
  "Fx_Gekomon_Attack_Projectile.webp": {
    "file": "Fx_Gekomon_Attack_Projectile.webp",
    "width": 72,
    "height": 68,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Gesomon_Projectile.webp": {
    "file": "Fx_Gesomon_Projectile.webp",
    "width": 128,
    "height": 128,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Gesomon_Projectile_Hit.webp": {
    "file": "Fx_Gesomon_Projectile_Hit.webp",
    "width": 180,
    "height": 270,
    "cols": 2,
    "rows": 3,
    "frames": 6
  },
  "Fx_Ghostmon_Attack_Hit.webp": {
    "file": "Fx_Ghostmon_Attack_Hit.webp",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Ghostmon_Projectile.webp": {
    "file": "Fx_Ghostmon_Projectile.webp",
    "width": 50,
    "height": 150,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Gigadramon_Projectile.webp": {
    "file": "Fx_Gigadramon_Projectile.webp",
    "width": 60,
    "height": 90,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Gomamon_Attack_Hit_A.webp": {
    "file": "Fx_Gomamon_Attack_Hit_A.webp",
    "width": 192,
    "height": 128,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Gomamon_Attack_Hit_B.webp": {
    "file": "Fx_Gomamon_Attack_Hit_B.webp",
    "width": 192,
    "height": 128,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Gomamon_Attack_Projectile.webp": {
    "file": "Fx_Gomamon_Attack_Projectile.webp",
    "width": 192,
    "height": 256,
    "cols": 3,
    "rows": 4,
    "frames": 12
  },
  "Fx_Gomamon_Attack_Projectile_Fish_A.webp": {
    "file": "Fx_Gomamon_Attack_Projectile_Fish_A.webp",
    "width": 32,
    "height": 32,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Gomamon_Attack_Projectile_Fish_B.webp": {
    "file": "Fx_Gomamon_Attack_Projectile_Fish_B.webp",
    "width": 32,
    "height": 32,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Gomamon_Attack_Projectile_Fish_C.webp": {
    "file": "Fx_Gomamon_Attack_Projectile_Fish_C.webp",
    "width": 32,
    "height": 32,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Gomamon_Attack_Projectile_Fish_D.webp": {
    "file": "Fx_Gomamon_Attack_Projectile_Fish_D.webp",
    "width": 32,
    "height": 32,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Greymon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Greymon_Attack_Projectile_Hit.webp",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Growlmon_Attack_Projectile.webp": {
    "file": "Fx_Growlmon_Attack_Projectile.webp",
    "width": 210,
    "height": 70,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Growlmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Growlmon_Attack_Projectile_Hit.webp",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Guardromon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Guardromon_Attack_Projectile_Hit.webp",
    "width": 240,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Guardromon_Projectile.webp": {
    "file": "Fx_Guardromon_Projectile.webp",
    "width": 60,
    "height": 90,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Guilmon_Attack_Projectile.webp": {
    "file": "Fx_Guilmon_Attack_Projectile.webp",
    "width": 120,
    "height": 40,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Guilmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Guilmon_Attack_Projectile_Hit.webp",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Guradromon_Gold_Projectile.webp": {
    "file": "Fx_Guradromon_Gold_Projectile.webp",
    "width": 60,
    "height": 90,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Hagurumon_Attack_Projectile.webp": {
    "file": "Fx_Hagurumon_Attack_Projectile.webp",
    "width": 256,
    "height": 128,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Halsemonon_Attack_Projectile.webp": {
    "file": "Fx_Halsemonon_Attack_Projectile.webp",
    "width": 360,
    "height": 120,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Hawkmon_Attack_Projectile.webp": {
    "file": "Fx_Hawkmon_Attack_Projectile.webp",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Hawkmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Hawkmon_Attack_Projectile_Hit.webp",
    "width": 330,
    "height": 330,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_HeavyLeomon_Attack_Hit.webp": {
    "file": "Fx_HeavyLeomon_Attack_Hit.webp",
    "width": 600,
    "height": 400,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_HerculesKabuterimon_Attack_Hit.webp": {
    "file": "Fx_HerculesKabuterimon_Attack_Hit.webp",
    "width": 660,
    "height": 440,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Hi-Commandramon_Attack_Projectile.webp": {
    "file": "Fx_Hi-Commandramon_Attack_Projectile.webp",
    "width": 180,
    "height": 180,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Hi-Commandramon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Hi-Commandramon_Attack_Projectile_Hit.webp",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_HiAndromon_Attack_Projectile.webp": {
    "file": "Fx_HiAndromon_Attack_Projectile.webp",
    "width": 300,
    "height": 300,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_HiAndromon_Attack_Projectile_Hit.webp": {
    "file": "Fx_HiAndromon_Attack_Projectile_Hit.webp",
    "width": 300,
    "height": 300,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_HippoGryphonmon_Attack_Projectile.webp": {
    "file": "Fx_HippoGryphonmon_Attack_Projectile.webp",
    "width": 440,
    "height": 440,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_HippoGryphonmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_HippoGryphonmon_Attack_Projectile_Hit.webp",
    "width": 560,
    "height": 560,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_HoverEspimon_Attack_Projectile.webp": {
    "file": "Fx_HoverEspimon_Attack_Projectile.webp",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_HoverEspimon_Attack_Projectile_Hit.webp": {
    "file": "Fx_HoverEspimon_Attack_Projectile_Hit.webp",
    "width": 390,
    "height": 260,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Hudiemon_Attack_Projectile.webp": {
    "file": "Fx_Hudiemon_Attack_Projectile.webp",
    "width": 240,
    "height": 80,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Hydramon_Attack_Projectile.webp": {
    "file": "Fx_Hydramon_Attack_Projectile.webp",
    "width": 480,
    "height": 160,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Hydramon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Hydramon_Attack_Projectile_Hit.webp",
    "width": 270,
    "height": 270,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Fx_Icemon_Attack_Projectile.webp": {
    "file": "Fx_Icemon_Attack_Projectile.webp",
    "width": 120,
    "height": 120,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Icemon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Icemon_Attack_Projectile_Hit.webp",
    "width": 420,
    "height": 140,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Ikkakumon_Attack_Hit.webp": {
    "file": "Fx_Ikkakumon_Attack_Hit.webp",
    "width": 384,
    "height": 256,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Ikkakumon_Attack_Projectile.webp": {
    "file": "Fx_Ikkakumon_Attack_Projectile.webp",
    "width": 100,
    "height": 300,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Imperialdramon_DragonMode_Attack_Projectile.webp": {
    "file": "Fx_Imperialdramon_DragonMode_Attack_Projectile.webp",
    "width": 47,
    "height": 49,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Imperialdramon_DragonMode_Attack_Projectile_Hit.webp": {
    "file": "Fx_Imperialdramon_DragonMode_Attack_Projectile_Hit.webp",
    "width": 900,
    "height": 900,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Imperialdramon_FighterMode_Attack_Hit.webp": {
    "file": "Fx_Imperialdramon_FighterMode_Attack_Hit.webp",
    "width": 690,
    "height": 460,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Itembox_Ling_B.webp": {
    "file": "Fx_Itembox_Ling_B.webp",
    "width": 74,
    "height": 74,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Jagamon_Attack_Projectile.webp": {
    "file": "Fx_Jagamon_Attack_Projectile.webp",
    "width": 200,
    "height": 100,
    "cols": 2,
    "rows": 1,
    "frames": 2
  },
  "Fx_Jagamon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Jagamon_Attack_Projectile_Hit.webp",
    "width": 280,
    "height": 280,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Jazardmon_Attack_Projectile.webp": {
    "file": "Fx_Jazardmon_Attack_Projectile.webp",
    "width": 360,
    "height": 120,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Jazardmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Jazardmon_Attack_Projectile_Hit.webp",
    "width": 330,
    "height": 220,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Jazarichmon_Attack_Projectile.webp": {
    "file": "Fx_Jazarichmon_Attack_Projectile.webp",
    "width": 260,
    "height": 260,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Jazarichmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Jazarichmon_Attack_Projectile_Hit.webp",
    "width": 320,
    "height": 320,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Kabuterimon_Projectile_Attack.webp": {
    "file": "Fx_Kabuterimon_Projectile_Attack.webp",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Kabuterimon_Projectile_Attack_Hit.webp": {
    "file": "Fx_Kabuterimon_Projectile_Attack_Hit.webp",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Keramon_Attack_Projectile.webp": {
    "file": "Fx_Keramon_Attack_Projectile.webp",
    "width": 120,
    "height": 40,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Kiwimon_Attack_Hit.webp": {
    "file": "Fx_Kiwimon_Attack_Hit.webp",
    "width": 528,
    "height": 260,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Kiwimon_Attack_Projectile.webp": {
    "file": "Fx_Kiwimon_Attack_Projectile.webp",
    "width": 122,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Kokatorimon_Attack_Projectile.webp": {
    "file": "Fx_Kokatorimon_Attack_Projectile.webp",
    "width": 100,
    "height": 50,
    "cols": 2,
    "rows": 1,
    "frames": 2
  },
  "Fx_Kokatorimon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Kokatorimon_Attack_Projectile_Hit.webp",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Koromon_Attack_Projectile.webp": {
    "file": "Fx_Koromon_Attack_Projectile.webp",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Koromon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Koromon_Attack_Projectile_Hit.webp",
    "width": 150,
    "height": 210,
    "cols": 2,
    "rows": 3,
    "frames": 5
  },
  "Fx_Kyubimon_Attack_Projectile.webp": {
    "file": "Fx_Kyubimon_Attack_Projectile.webp",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Kyubimon_Attack_Projectile_Hit_A.webp": {
    "file": "Fx_Kyubimon_Attack_Projectile_Hit_A.webp",
    "width": 270,
    "height": 270,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Fx_Kyubimon_Attack_Projectile_Hit_B.webp": {
    "file": "Fx_Kyubimon_Attack_Projectile_Hit_B.webp",
    "width": 180,
    "height": 120,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Kyukimon_Attack_Hit.webp": {
    "file": "Fx_Kyukimon_Attack_Hit.webp",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_LadyDevimon_Attack_Hit.webp": {
    "file": "Fx_LadyDevimon_Attack_Hit.webp",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_LadyDevimon_Projectile.webp": {
    "file": "Fx_LadyDevimon_Projectile.webp",
    "width": 200,
    "height": 200,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Lalamon_Attack_Projectile.webp": {
    "file": "Fx_Lalamon_Attack_Projectile.webp",
    "width": 90,
    "height": 30,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Lalamon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Lalamon_Attack_Projectile_Hit.webp",
    "width": 180,
    "height": 120,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Lavogaritamon_Attack_Projectile.webp": {
    "file": "Fx_Lavogaritamon_Attack_Projectile.webp",
    "width": 660,
    "height": 660,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Lavogaritamon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Lavogaritamon_Attack_Projectile_Hit.webp",
    "width": 600,
    "height": 400,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Leomon_Attack_Projectile.webp": {
    "file": "Fx_Leomon_Attack_Projectile.webp",
    "width": 90,
    "height": 240,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Lilamon_Attack_Projectile.webp": {
    "file": "Fx_Lilamon_Attack_Projectile.webp",
    "width": 780,
    "height": 260,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Lilamon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Lilamon_Attack_Projectile_Hit.webp",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Lillymon_Attack_Projectile.webp": {
    "file": "Fx_Lillymon_Attack_Projectile.webp",
    "width": 480,
    "height": 160,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Lillymon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Lillymon_Attack_Projectile_Hit.webp",
    "width": 450,
    "height": 450,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Machinedramon_Attack_Projectile.webp": {
    "file": "Fx_Machinedramon_Attack_Projectile.webp",
    "width": 780,
    "height": 520,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Machinedramon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Machinedramon_Attack_Projectile_Hit.webp",
    "width": 600,
    "height": 400,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Machmon_Attack_Projectile.webp": {
    "file": "Fx_Machmon_Attack_Projectile.webp",
    "width": 60,
    "height": 60,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Madleomon_Attack_Projectile.webp": {
    "file": "Fx_Madleomon_Attack_Projectile.webp",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Madleomon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Madleomon_Attack_Projectile_Hit.webp",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_MagnaAngemon_Attack_Hit.webp": {
    "file": "Fx_MagnaAngemon_Attack_Hit.webp",
    "width": 750,
    "height": 750,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Magnadramon_Attack_Projectile.webp": {
    "file": "Fx_Magnadramon_Attack_Projectile.webp",
    "width": 480,
    "height": 240,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Magnadramon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Magnadramon_Attack_Projectile_Hit.webp",
    "width": 600,
    "height": 600,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Mammothmon_Attack_Hit.webp": {
    "file": "Fx_Mammothmon_Attack_Hit.webp",
    "width": 510,
    "height": 510,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_MarineBullmon_Attack_Projectile.webp": {
    "file": "Fx_MarineBullmon_Attack_Projectile.webp",
    "width": 81,
    "height": 108,
    "cols": 1,
    "rows": 2,
    "frames": 2
  },
  "Fx_MarineBullmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_MarineBullmon_Attack_Projectile_Hit.webp",
    "width": 375,
    "height": 232,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_MegaGargomon_Attack_Projectile_A.webp": {
    "file": "Fx_MegaGargomon_Attack_Projectile_A.webp",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_MegaGargomon_Attack_Projectile_B.webp": {
    "file": "Fx_MegaGargomon_Attack_Projectile_B.webp",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_MegaGargomon_Attack_Projectile_Hit_A.webp": {
    "file": "Fx_MegaGargomon_Attack_Projectile_Hit_A.webp",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_MegaGargomon_Attack_Projectile_Hit_B.webp": {
    "file": "Fx_MegaGargomon_Attack_Projectile_Hit_B.webp",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_MegaKabuterimon_Attack_Projectile.webp": {
    "file": "Fx_MegaKabuterimon_Attack_Projectile.webp",
    "width": 420,
    "height": 140,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_MegaKabuterimon_Attack_Projectile_Hit.webp": {
    "file": "Fx_MegaKabuterimon_Attack_Projectile_Hit.webp",
    "width": 450,
    "height": 300,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_MegaSeadramon_Attack_Projectile.webp": {
    "file": "Fx_MegaSeadramon_Attack_Projectile.webp",
    "width": 450,
    "height": 150,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_MegaSeadramon_Attack_Projectile_Hit_A.webp": {
    "file": "Fx_MegaSeadramon_Attack_Projectile_Hit_A.webp",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_MegaSeadramon_Attack_Projectile_Hit_B.webp": {
    "file": "Fx_MegaSeadramon_Attack_Projectile_Hit_B.webp",
    "width": 450,
    "height": 300,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Mekanorimon_Attack_Projectile.webp": {
    "file": "Fx_Mekanorimon_Attack_Projectile.webp",
    "width": 300,
    "height": 100,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Mekanorimon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Mekanorimon_Attack_Projectile_Hit.webp",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Member_AT_Hit_Dark_0.webp": {
    "file": "Fx_Member_AT_Hit_Dark_0.webp",
    "width": 172,
    "height": 168,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Hit_Fire_0.webp": {
    "file": "Fx_Member_AT_Hit_Fire_0.webp",
    "width": 166,
    "height": 166,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Hit_Lightning_0.webp": {
    "file": "Fx_Member_AT_Hit_Lightning_0.webp",
    "width": 244,
    "height": 256,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Hit_Lightning_1.webp": {
    "file": "Fx_Member_AT_Hit_Lightning_1.webp",
    "width": 244,
    "height": 256,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Hit_Normal.webp": {
    "file": "Fx_Member_AT_Hit_Normal.webp",
    "width": 327,
    "height": 242,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Member_AT_Hit_Poison.webp": {
    "file": "Fx_Member_AT_Hit_Poison.webp",
    "width": 261,
    "height": 186,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Member_AT_Hit_Slash_0.webp": {
    "file": "Fx_Member_AT_Hit_Slash_0.webp",
    "width": 411,
    "height": 268,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Member_AT_Hit_Water.webp": {
    "file": "Fx_Member_AT_Hit_Water.webp",
    "width": 303,
    "height": 202,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Member_AT_Trail_Fire_0.webp": {
    "file": "Fx_Member_AT_Trail_Fire_0.webp",
    "width": 160,
    "height": 216,
    "cols": 1,
    "rows": 2,
    "frames": 2
  },
  "Fx_Member_AT_Trail_Paritcle.webp": {
    "file": "Fx_Member_AT_Trail_Paritcle.webp",
    "width": 16,
    "height": 16,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Member_AT_Trail_Paritcle_Dark.webp": {
    "file": "Fx_Member_AT_Trail_Paritcle_Dark.webp",
    "width": 128,
    "height": 128,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Trail_Paritcle_Fire.webp": {
    "file": "Fx_Member_AT_Trail_Paritcle_Fire.webp",
    "width": 64,
    "height": 64,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Trail_Paritcle_Leaf.webp": {
    "file": "Fx_Member_AT_Trail_Paritcle_Leaf.webp",
    "width": 128,
    "height": 128,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Trail_Paritcle_Light.webp": {
    "file": "Fx_Member_AT_Trail_Paritcle_Light.webp",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Member_AT_Trail_Paritcle_Light_0.webp": {
    "file": "Fx_Member_AT_Trail_Paritcle_Light_0.webp",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Member_AT_Trail_Paritcle_Lightning.webp": {
    "file": "Fx_Member_AT_Trail_Paritcle_Lightning.webp",
    "width": 256,
    "height": 256,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Trail_Paritcle_Water.webp": {
    "file": "Fx_Member_AT_Trail_Paritcle_Water.webp",
    "width": 120,
    "height": 120,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Meramon_Attack_Hit.webp": {
    "file": "Fx_Meramon_Attack_Hit.webp",
    "width": 360,
    "height": 360,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Fx_MetalGarurumon_Attack_Hit.webp": {
    "file": "Fx_MetalGarurumon_Attack_Hit.webp",
    "width": 840,
    "height": 840,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_MetalGreymon_Attack_Projectile.webp": {
    "file": "Fx_MetalGreymon_Attack_Projectile.webp",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_MetalGreymon_Attack_Projectile_Hit.webp": {
    "file": "Fx_MetalGreymon_Attack_Projectile_Hit.webp",
    "width": 840,
    "height": 840,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_MetalSeadramon_Attack_Hit.webp": {
    "file": "Fx_MetalSeadramon_Attack_Hit.webp",
    "width": 690,
    "height": 460,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Meteormon_Attack_Projectile.webp": {
    "file": "Fx_Meteormon_Attack_Projectile.webp",
    "width": 460,
    "height": 460,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Meteormon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Meteormon_Attack_Projectile_Hit.webp",
    "width": 480,
    "height": 480,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Minomon_Attack_Projectile.webp": {
    "file": "Fx_Minomon_Attack_Projectile.webp",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Missimon_Attack_Hit.webp": {
    "file": "Fx_Missimon_Attack_Hit.webp",
    "width": 160,
    "height": 160,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Mojyamon_Attack_Projectile.webp": {
    "file": "Fx_Mojyamon_Attack_Projectile.webp",
    "width": 110,
    "height": 330,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Monzaemon_Attack_Projectile.webp": {
    "file": "Fx_Monzaemon_Attack_Projectile.webp",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Monzaemon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Monzaemon_Attack_Projectile_Hit.webp",
    "width": 390,
    "height": 130,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Mushroomon_Attack_Projectile.webp": {
    "file": "Fx_Mushroomon_Attack_Projectile.webp",
    "width": 30,
    "height": 30,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Myotismon_Attack_Projectile.webp": {
    "file": "Fx_Myotismon_Attack_Projectile.webp",
    "width": 200,
    "height": 200,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Myotismon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Myotismon_Attack_Projectile_Hit.webp",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Nefertimon_attack_Projceile.webp": {
    "file": "Fx_Nefertimon_attack_Projceile.webp",
    "width": 40,
    "height": 40,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Numemon_Attack_Hit.webp": {
    "file": "Fx_Numemon_Attack_Hit.webp",
    "width": 276,
    "height": 166,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Numemon_Projectile.webp": {
    "file": "Fx_Numemon_Projectile.webp",
    "width": 40,
    "height": 40,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Nyokimon_Attack_Projectile.webp": {
    "file": "Fx_Nyokimon_Attack_Projectile.webp",
    "width": 180,
    "height": 60,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Nyokimon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Nyokimon_Attack_Projectile_Hit.webp",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Oboromon_Attack_Hit.webp": {
    "file": "Fx_Oboromon_Attack_Hit.webp",
    "width": 540,
    "height": 360,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Octomon_Projectile.webp": {
    "file": "Fx_Octomon_Projectile.webp",
    "width": 150,
    "height": 50,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Otamamon_Attack_Hit.webp": {
    "file": "Fx_Otamamon_Attack_Hit.webp",
    "width": 428,
    "height": 214,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Otamamon_Attack_Projectile.webp": {
    "file": "Fx_Otamamon_Attack_Projectile.webp",
    "width": 90,
    "height": 78,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Pagumon_Attack_Projectile.webp": {
    "file": "Fx_Pagumon_Attack_Projectile.webp",
    "width": 90,
    "height": 78,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Pagumon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Pagumon_Attack_Projectile_Hit.webp",
    "width": 428,
    "height": 214,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Paildramon_Attack_Hit.webp": {
    "file": "Fx_Paildramon_Attack_Hit.webp",
    "width": 690,
    "height": 460,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Palmon_Attack_Hit_A.webp": {
    "file": "Fx_Palmon_Attack_Hit_A.webp",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Palmon_Attack_Hit_B.webp": {
    "file": "Fx_Palmon_Attack_Hit_B.webp",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Parrotmon_Attack_Hit.webp": {
    "file": "Fx_Parrotmon_Attack_Hit.webp",
    "width": 780,
    "height": 520,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Patamon_Attack_Projcetile.webp": {
    "file": "Fx_Patamon_Attack_Projcetile.webp",
    "width": 240,
    "height": 160,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Patamon_Attack_Projcetile_Hit.webp": {
    "file": "Fx_Patamon_Attack_Projcetile_Hit.webp",
    "width": 240,
    "height": 160,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Pegasusmon_attack_Projceile.webp": {
    "file": "Fx_Pegasusmon_attack_Projceile.webp",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Pegasusmon_attack_Projceile_Hit.webp": {
    "file": "Fx_Pegasusmon_attack_Projceile_Hit.webp",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Petermon_Attack_Projectile.webp": {
    "file": "Fx_Petermon_Attack_Projectile.webp",
    "width": 140,
    "height": 140,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Petermon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Petermon_Attack_Projectile_Hit.webp",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 4
  },
  "Fx_Phoenixmon_Attack_Projectile.webp": {
    "file": "Fx_Phoenixmon_Attack_Projectile.webp",
    "width": 240,
    "height": 240,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Phoenixmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Phoenixmon_Attack_Projectile_Hit.webp",
    "width": 880,
    "height": 660,
    "cols": 4,
    "rows": 3,
    "frames": 12
  },
  "Fx_Phoenixmon_Attack_Projectile_Hit_2.webp": {
    "file": "Fx_Phoenixmon_Attack_Projectile_Hit_2.webp",
    "width": 240,
    "height": 240,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Picodevilmon_Attack_Projectile.webp": {
    "file": "Fx_Picodevilmon_Attack_Projectile.webp",
    "width": 60,
    "height": 60,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Picodevilmon_Attack_Projectile_2.webp": {
    "file": "Fx_Picodevilmon_Attack_Projectile_2.webp",
    "width": 70,
    "height": 70,
    "cols": 1,
    "rows": 2,
    "frames": 2
  },
  "Fx_Piedmon_Attack_Projectile.webp": {
    "file": "Fx_Piedmon_Attack_Projectile.webp",
    "width": 540,
    "height": 180,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Piedmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Piedmon_Attack_Projectile_Hit.webp",
    "width": 690,
    "height": 690,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Pinamon_Attack_Projectile.webp": {
    "file": "Fx_Pinamon_Attack_Projectile.webp",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Pinamon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Pinamon_Attack_Projectile_Hit.webp",
    "width": 180,
    "height": 120,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Piximon_Projectile.webp": {
    "file": "Fx_Piximon_Projectile.webp",
    "width": 128,
    "height": 128,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_PolarBearmon_Attack_Projectile.webp": {
    "file": "Fx_PolarBearmon_Attack_Projectile.webp",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_PolarBearmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_PolarBearmon_Attack_Projectile_Hit.webp",
    "width": 300,
    "height": 300,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Porcupamon_Attack_Projectile.webp": {
    "file": "Fx_Porcupamon_Attack_Projectile.webp",
    "width": 90,
    "height": 90,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Poromon_Attack_Projectile.webp": {
    "file": "Fx_Poromon_Attack_Projectile.webp",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Poromon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Poromon_Attack_Projectile_Hit.webp",
    "width": 160,
    "height": 160,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Pumpkinmon_Attack_Projectile.webp": {
    "file": "Fx_Pumpkinmon_Attack_Projectile.webp",
    "width": 61,
    "height": 53,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Puttimon_Attack_Projectile.webp": {
    "file": "Fx_Puttimon_Attack_Projectile.webp",
    "width": 90,
    "height": 30,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Puttimon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Puttimon_Attack_Projectile_Hit.webp",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_RaijiLudomon_Attack_Projectile.webp": {
    "file": "Fx_RaijiLudomon_Attack_Projectile.webp",
    "width": 300,
    "height": 100,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_RaijiLudomon_Attack_Projectile_Hit.webp": {
    "file": "Fx_RaijiLudomon_Attack_Projectile_Hit.webp",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Rapidmon_Attack_Projectile.webp": {
    "file": "Fx_Rapidmon_Attack_Projectile.webp",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Rapidmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Rapidmon_Attack_Projectile_Hit.webp",
    "width": 420,
    "height": 420,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Raremon_Attack_Projectile.webp": {
    "file": "Fx_Raremon_Attack_Projectile.webp",
    "width": 180,
    "height": 60,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Raremon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Raremon_Attack_Projectile_Hit.webp",
    "width": 180,
    "height": 120,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Relemon_Attack_Projectile.webp": {
    "file": "Fx_Relemon_Attack_Projectile.webp",
    "width": 150,
    "height": 50,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Relemon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Relemon_Attack_Projectile_Hit.webp",
    "width": 150,
    "height": 150,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Renamon_Attack_Projectile.webp": {
    "file": "Fx_Renamon_Attack_Projectile.webp",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Renamon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Renamon_Attack_Projectile_Hit.webp",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Roachmon_Attack_Projectile_0.webp": {
    "file": "Fx_Roachmon_Attack_Projectile_0.webp",
    "width": 32,
    "height": 32,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Roachmon_Attack_Projectile_1.webp": {
    "file": "Fx_Roachmon_Attack_Projectile_1.webp",
    "width": 30,
    "height": 30,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Roachmon_Attack_Projectile_2.webp": {
    "file": "Fx_Roachmon_Attack_Projectile_2.webp",
    "width": 30,
    "height": 30,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Roachmon_Attack_Projectile_3.webp": {
    "file": "Fx_Roachmon_Attack_Projectile_3.webp",
    "width": 30,
    "height": 30,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Rosemon_Attack_Hit.webp": {
    "file": "Fx_Rosemon_Attack_Hit.webp",
    "width": 600,
    "height": 600,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Sakuyamon_Attack_Projectile_Add.webp": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Add.webp",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_B.webp": {
    "file": "Fx_Sakuyamon_Attack_Projectile_B.webp",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_G.webp": {
    "file": "Fx_Sakuyamon_Attack_Projectile_G.webp",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Hit.webp",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_Hit_B.webp": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Hit_B.webp",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_Hit_G.webp": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Hit_G.webp",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_Hit_R.webp": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Hit_R.webp",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_Hit_Y.webp": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Hit_Y.webp",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_R.webp": {
    "file": "Fx_Sakuyamon_Attack_Projectile_R.webp",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_Y.webp": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Y.webp",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Salamon_Attack_Projectile_0.webp": {
    "file": "Fx_Salamon_Attack_Projectile_0.webp",
    "width": 42,
    "height": 42,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Salamon_Attack_Projectile_1.webp": {
    "file": "Fx_Salamon_Attack_Projectile_1.webp",
    "width": 42,
    "height": 42,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Salamon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Salamon_Attack_Projectile_Hit.webp",
    "width": 210,
    "height": 210,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Sangomon_Attack_Projectile.webp": {
    "file": "Fx_Sangomon_Attack_Projectile.webp",
    "width": 40,
    "height": 40,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Scorpiomon_Attack_Projectile.webp": {
    "file": "Fx_Scorpiomon_Attack_Projectile.webp",
    "width": 360,
    "height": 120,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Seadramon_Attack_Projectile.webp": {
    "file": "Fx_Seadramon_Attack_Projectile.webp",
    "width": 60,
    "height": 60,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Seadramon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Seadramon_Attack_Projectile_Hit.webp",
    "width": 240,
    "height": 160,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Seraphimon_Attack_Projectile.webp": {
    "file": "Fx_Seraphimon_Attack_Projectile.webp",
    "width": 360,
    "height": 120,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Seraphimon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Seraphimon_Attack_Projectile_Hit.webp",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Shakkoumon_Attack_Hit.webp": {
    "file": "Fx_Shakkoumon_Attack_Hit.webp",
    "width": 900,
    "height": 600,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Shellmon_Attack_Projectile.webp": {
    "file": "Fx_Shellmon_Attack_Projectile.webp",
    "width": 180,
    "height": 540,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_ShogunGekomon_Attack_Hit.webp": {
    "file": "Fx_ShogunGekomon_Attack_Hit.webp",
    "width": 320,
    "height": 160,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_ShogunGekomon_Attack_Projectile.webp": {
    "file": "Fx_ShogunGekomon_Attack_Projectile.webp",
    "width": 216,
    "height": 92,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Silphymon_Attack_Projectile.webp": {
    "file": "Fx_Silphymon_Attack_Projectile.webp",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Silphymon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Silphymon_Attack_Projectile_Hit.webp",
    "width": 390,
    "height": 260,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sistermon_Ciel_Attack_Hit.webp": {
    "file": "Fx_Sistermon_Ciel_Attack_Hit.webp",
    "width": 260,
    "height": 260,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Sistermon_Noir_Attack_Hit_A.webp": {
    "file": "Fx_Sistermon_Noir_Attack_Hit_A.webp",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Sistermon_Noir_Attack_Hit_B.webp": {
    "file": "Fx_Sistermon_Noir_Attack_Hit_B.webp",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Skadimon_Attack_Hit_A.webp": {
    "file": "Fx_Skadimon_Attack_Hit_A.webp",
    "width": 90,
    "height": 90,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Skadimon_Attack_Hit_B.webp": {
    "file": "Fx_Skadimon_Attack_Hit_B.webp",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Skadimon_Attack_Hit_C.webp": {
    "file": "Fx_Skadimon_Attack_Hit_C.webp",
    "width": 70,
    "height": 70,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Skadimon_Attack_Hit_D.webp": {
    "file": "Fx_Skadimon_Attack_Hit_D.webp",
    "width": 70,
    "height": 70,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_SkullKnightmon_Attack_Hit.webp": {
    "file": "Fx_SkullKnightmon_Attack_Hit.webp",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_SlashAngemon_Projectile.webp": {
    "file": "Fx_SlashAngemon_Projectile.webp",
    "width": 480,
    "height": 480,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Fx_SlashAngemon_Projectile_Hit.webp": {
    "file": "Fx_SlashAngemon_Projectile_Hit.webp",
    "width": 540,
    "height": 540,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Solarmon_Attack_Projectile.webp": {
    "file": "Fx_Solarmon_Attack_Projectile.webp",
    "width": 256,
    "height": 128,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Starmon_Attack_Projectile.webp": {
    "file": "Fx_Starmon_Attack_Projectile.webp",
    "width": 120,
    "height": 40,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Stingmon_Attack_Hit_0.webp": {
    "file": "Fx_Stingmon_Attack_Hit_0.webp",
    "width": 200,
    "height": 200,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Stingmon_Attack_Hit_1.webp": {
    "file": "Fx_Stingmon_Attack_Hit_1.webp",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Sunflowmon_Attack_Projectile.webp": {
    "file": "Fx_Sunflowmon_Attack_Projectile.webp",
    "width": 140,
    "height": 140,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Sunflowmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Sunflowmon_Attack_Projectile_Hit.webp",
    "width": 360,
    "height": 120,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Tankdramon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Tankdramon_Attack_Projectile_Hit.webp",
    "width": 780,
    "height": 520,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Tankmon_Attack_Projectile.webp": {
    "file": "Fx_Tankmon_Attack_Projectile.webp",
    "width": 24,
    "height": 24,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Taomon_Attack_Projectile.webp": {
    "file": "Fx_Taomon_Attack_Projectile.webp",
    "width": 200,
    "height": 200,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Taomon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Taomon_Attack_Projectile_Hit.webp",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Tentomon_Attack_Hit.webp": {
    "file": "Fx_Tentomon_Attack_Hit.webp",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Terriermon_Attack_Projectile.webp": {
    "file": "Fx_Terriermon_Attack_Projectile.webp",
    "width": 300,
    "height": 100,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Terriermon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Terriermon_Attack_Projectile_Hit.webp",
    "width": 280,
    "height": 280,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_TiaLudomon_Attack_Projectile.webp": {
    "file": "Fx_TiaLudomon_Attack_Projectile.webp",
    "width": 240,
    "height": 120,
    "cols": 2,
    "rows": 1,
    "frames": 2
  },
  "Fx_TiaLudomon_Attack_Projectile_Hit.webp": {
    "file": "Fx_TiaLudomon_Attack_Projectile_Hit.webp",
    "width": 180,
    "height": 180,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Tobiumon_Attack_Projectile.webp": {
    "file": "Fx_Tobiumon_Attack_Projectile.webp",
    "width": 240,
    "height": 160,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Tobiumon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Tobiumon_Attack_Projectile_Hit.webp",
    "width": 240,
    "height": 240,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Togemon_Attack_Projectile.webp": {
    "file": "Fx_Togemon_Attack_Projectile.webp",
    "width": 120,
    "height": 120,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Togemon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Togemon_Attack_Projectile_Hit.webp",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Tortomon_Attack_Projectile.webp": {
    "file": "Fx_Tortomon_Attack_Projectile.webp",
    "width": 70,
    "height": 70,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Troopmon_Attack_Hit.webp": {
    "file": "Fx_Troopmon_Attack_Hit.webp",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Tumblemon_Attack_Projectile.webp": {
    "file": "Fx_Tumblemon_Attack_Projectile.webp",
    "width": 40,
    "height": 40,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Tumblemon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Tumblemon_Attack_Projectile_Hit.webp",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Tuskmon_Attack_Hit.webp": {
    "file": "Fx_Tuskmon_Attack_Hit.webp",
    "width": 240,
    "height": 80,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Tyrannomon_Attack_Projectile.webp": {
    "file": "Fx_Tyrannomon_Attack_Projectile.webp",
    "width": 140,
    "height": 140,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Tyrannomon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Tyrannomon_Attack_Projectile_Hit.webp",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Unimon_Attack_Projectile.webp": {
    "file": "Fx_Unimon_Attack_Projectile.webp",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Unimon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Unimon_Attack_Projectile_Hit.webp",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Valkyrimon_Attack_Projectile.webp": {
    "file": "Fx_Valkyrimon_Attack_Projectile.webp",
    "width": 450,
    "height": 150,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Valkyrimon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Valkyrimon_Attack_Projectile_Hit.webp",
    "width": 600,
    "height": 400,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Vikemon_Attack_Hit_0.webp": {
    "file": "Fx_Vikemon_Attack_Hit_0.webp",
    "width": 256,
    "height": 256,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Vikemon_Attack_Hit_1.webp": {
    "file": "Fx_Vikemon_Attack_Hit_1.webp",
    "width": 480,
    "height": 420,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Vikemon_Attack_Hit_2.webp": {
    "file": "Fx_Vikemon_Attack_Hit_2.webp",
    "width": 720,
    "height": 570,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Vikemon_Attack_Projectile_0.webp": {
    "file": "Fx_Vikemon_Attack_Projectile_0.webp",
    "width": 240,
    "height": 80,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Vikemon_Attack_Projectile_1.webp": {
    "file": "Fx_Vikemon_Attack_Projectile_1.webp",
    "width": 48,
    "height": 35,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Vilemon_Projectile.webp": {
    "file": "Fx_Vilemon_Projectile.webp",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Viximon_Attack_Hit.webp": {
    "file": "Fx_Viximon_Attack_Hit.webp",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_WarGreymon_Adventure_Attack_Projectile.webp": {
    "file": "Fx_WarGreymon_Adventure_Attack_Projectile.webp",
    "width": 440,
    "height": 440,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_WarGreymon_Adventure_Attack_Projectile_Hit.webp": {
    "file": "Fx_WarGreymon_Adventure_Attack_Projectile_Hit.webp",
    "width": 900,
    "height": 900,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Fx_WarGreymon_Attack_Projectile.webp": {
    "file": "Fx_WarGreymon_Attack_Projectile.webp",
    "width": 440,
    "height": 440,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_WarGreymon_Attack_Projectile_Hit.webp": {
    "file": "Fx_WarGreymon_Attack_Projectile_Hit.webp",
    "width": 990,
    "height": 990,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_WarGreymon_Attack_Projectile_Hit_B.webp": {
    "file": "Fx_WarGreymon_Attack_Projectile_Hit_B.webp",
    "width": 200,
    "height": 200,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_WarGrowlmon_Attack_Projectile_0.webp": {
    "file": "Fx_WarGrowlmon_Attack_Projectile_0.webp",
    "width": 53,
    "height": 54,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_WarGrowlmon_Attack_Projectile_1.webp": {
    "file": "Fx_WarGrowlmon_Attack_Projectile_1.webp",
    "width": 210,
    "height": 70,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_WarGrowlmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_WarGrowlmon_Attack_Projectile_Hit.webp",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_WarGrowlmon_Attack_Projectile_Hit_0.webp": {
    "file": "Fx_WarGrowlmon_Attack_Projectile_Hit_0.webp",
    "width": 53,
    "height": 54,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_WarGrowlmon_Attack_Projectile_Hit_1.webp": {
    "file": "Fx_WarGrowlmon_Attack_Projectile_Hit_1.webp",
    "width": 35,
    "height": 36,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_WaruMonzaemon_Projectile.webp": {
    "file": "Fx_WaruMonzaemon_Projectile.webp",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_WereGarurumon_Attack_Hit.webp": {
    "file": "Fx_WereGarurumon_Attack_Hit.webp",
    "width": 400,
    "height": 400,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Wingdramon_Attack_Projectile.webp": {
    "file": "Fx_Wingdramon_Attack_Projectile.webp",
    "width": 580,
    "height": 580,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Wingdramon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Wingdramon_Attack_Projectile_Hit.webp",
    "width": 720,
    "height": 480,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Wormmon_Attack_Projectile.webp": {
    "file": "Fx_Wormmon_Attack_Projectile.webp",
    "width": 210,
    "height": 210,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Wormmon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Wormmon_Attack_Projectile_Hit.webp",
    "width": 300,
    "height": 300,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Yakiimon_Attack_Hit.webp": {
    "file": "Fx_Yakiimon_Attack_Hit.webp",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Youkomon_Attack_Projectile.webp": {
    "file": "Fx_Youkomon_Attack_Projectile.webp",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Youkomon_Attack_Projectile_Hit_A.webp": {
    "file": "Fx_Youkomon_Attack_Projectile_Hit_A.webp",
    "width": 270,
    "height": 270,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Fx_Youkomon_Attack_Projectile_Hit_B.webp": {
    "file": "Fx_Youkomon_Attack_Projectile_Hit_B.webp",
    "width": 180,
    "height": 120,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Yukimibotamon_Attack_Projectile.webp": {
    "file": "Fx_Yukimibotamon_Attack_Projectile.webp",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Yukimibotamon_Attack_Projectile_Hit.webp": {
    "file": "Fx_Yukimibotamon_Attack_Projectile_Hit.webp",
    "width": 140,
    "height": 140,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_ZubaEagermon_Attack_Hit.webp": {
    "file": "Fx_ZubaEagermon_Attack_Hit.webp",
    "width": 240,
    "height": 240,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Zudomon_Attack_Hit_A.webp": {
    "file": "Fx_Zudomon_Attack_Hit_A.webp",
    "width": 450,
    "height": 300,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Zudomon_Attack_Projectile.webp": {
    "file": "Fx_Zudomon_Attack_Projectile.webp",
    "width": 128,
    "height": 384,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Sheet_Electricity01.webp": {
    "file": "Sheet_Electricity01.webp",
    "width": 366,
    "height": 366,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Sheet_Electricity02.webp": {
    "file": "Sheet_Electricity02.webp",
    "width": 366,
    "height": 244,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Sheet_Electricity03.webp": {
    "file": "Sheet_Electricity03.webp",
    "width": 366,
    "height": 244,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Sheet_Fire1.webp": {
    "file": "Sheet_Fire1.webp",
    "width": 279,
    "height": 222,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Sheet_Fire2.webp": {
    "file": "Sheet_Fire2.webp",
    "width": 279,
    "height": 222,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Sheet_Smoke_05.webp": {
    "file": "Sheet_Smoke_05.webp",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Sheet_wisp01.webp": {
    "file": "Sheet_wisp01.webp",
    "width": 393,
    "height": 262,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Skill_Start_000_A.webp": {
    "file": "Skill_Start_000_A.webp",
    "width": 384,
    "height": 384,
    "cols": 3,
    "rows": 3,
    "frames": 5
  },
  "Skill_Start_000_B.webp": {
    "file": "Skill_Start_000_B.webp",
    "width": 256,
    "height": 256,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Skill_Start_000_D.webp": {
    "file": "Skill_Start_000_D.webp",
    "width": 384,
    "height": 384,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Skill_Start_000_E.webp": {
    "file": "Skill_Start_000_E.webp",
    "width": 147,
    "height": 147,
    "cols": 1,
    "rows": 1,
    "frames": 1
  }
};

export interface SpeciesVfxEntry {
  projectile?: string;
  hit?: string;
  tintFilter?: string;
}

export const SPECIES_VFX_FILES: Record<string, SpeciesVfxEntry> = {
  "exveemon": {
    "projectile": "Exveemon_Attack_Projectile.webp"
  },
  "agumon": {
    "projectile": "Fx_Agumon_Attack_Projectile.webp",
    "hit": "Fx_Agumon_Attack_Projectile_Hit.webp"
  },
  "akatorimon": {
    "projectile": "Fx_Akatorimon_Attack_Projectile.webp",
    "hit": "Fx_Akatorimon_Attack_Projectile_Hit.webp"
  },
  "andromon": {
    "projectile": "Fx_Andromon_Attack_Projceile.webp",
    "hit": "Fx_Andromon_Attack_Projceile_Hit.webp"
  },
  "angemon": {
    "hit": "Fx_Angelmon_Attack_Hit.webp"
  },
  "angewomon": {
    "projectile": "Fx_Angelwomon_Attack_Projectile.webp",
    "hit": "Fx_Angelwomon_Attack_Projectile_Hit.webp"
  },
  "ankiromon": {
    "hit": "Fx_Ankylomon_Attack_Hit.webp"
  },
  "aquilamon": {
    "projectile": "Fx_Aquilamon_Attack_Projectile.webp",
    "hit": "Fx_Aquilamon_Attack_Projectile_Hit.webp"
  },
  "armageddemon": {
    "projectile": "Fx_Armageddemon_Attack_Projectile.webp",
    "hit": "Fx_Armageddemon_Attack_Projectile_Hit.webp"
  },
  "bakemon": {
    "projectile": "Fx_Bakemon_Attack_Projectile.webp"
  },
  "birdramon": {
    "projectile": "Fx_Birdramon_Attack_Projectile.webp",
    "hit": "Fx_Birdramon_Attack_Projectile_Hit.webp"
  },
  "biyomon": {
    "projectile": "Fx_Biyomon_Attack_Projectile.webp",
    "hit": "Fx_Biyomon_Attack_Projectile_Hit.webp"
  },
  "bluemeramon": {
    "projectile": "Fx_BlueMeramon_Attack_Projectile.webp",
    "hit": "Fx_BlueMeramon_Attack_Projectile_Hit.webp"
  },
  "bryweludramon": {
    "projectile": "Fx_BryweLudramon_Attack_Projectile.webp",
    "hit": "Fx_BryweLudramon_Attack_Projectile_Hit.webp"
  },
  "budmon": {
    "projectile": "Fx_Budmon_Attack_Projectile.webp",
    "hit": "Fx_Budmon_Attack_Projectile_Hit.webp"
  },
  "bukamon": {
    "hit": "Fx_Bukamon_Attack_Hit.webp",
    "projectile": "Fx_Bukamon_Attack_Projectile.webp"
  },
  "candlemon": {
    "hit": "Fx_Candlemon_Attack_Hit.webp",
    "projectile": "Fx_Candlemon_Projectile.webp"
  },
  "cherrymon": {
    "projectile": "Fx_Cherrymon_Attack_Projectile.webp"
  },
  "chibomon": {
    "projectile": "Fx_Chibomon_Attack_Projectile.webp",
    "hit": "Fx_Chibomon_Attack_Projectile_Hit.webp"
  },
  "choromon": {
    "projectile": "Fx_Choromon_Attack_Projectile.webp",
    "hit": "Fx_Choromon_Attack_Projectile_Hit.webp"
  },
  "cupimon": {
    "projectile": "Fx_Cupimon_Attack_Projectile.webp",
    "hit": "Fx_Cupimon_Attack_Projectile_Hit.webp"
  },
  "datamon": {
    "projectile": "Fx_Datamon_Attack_Projectile.webp"
  },
  "demiveemon": {
    "projectile": "Fx_Chibomon_Attack_Projectile.webp",
    "hit": "Fx_Chibomon_Attack_Projectile_Hit.webp"
  },
  "demimeramon": {
    "projectile": "Fx_DemiMeramon_Attack_Projectile.webp"
  },
  "diablomon": {
    "projectile": "Fx_Diablomon_Attack_Projectile.webp"
  },
  "digitamamon": {
    "projectile": "Fx_Digitamamon_Attack_Projectile_A.webp",
    "hit": "Fx_Digitamamon_Attack_Projectile_Hit.webp"
  },
  "digmon": {
    "projectile": "Fx_Digmon_attack_Projceile.webp",
    "hit": "Fx_Digmon_attack_Projceile_Hit.webp"
  },
  "dinobeemon": {
    "hit": "Fx_Dinobeemon_Attack_Hit.webp"
  },
  "divermon": {
    "projectile": "Fx_Divermon_Attack_Projectile.webp"
  },
  "dokugumon": {
    "hit": "Fx_Dokugumon_Attack_Hit.webp"
  },
  "dracmon": {
    "projectile": "Fx_Dracmon_Attack_Projectile.webp",
    "hit": "Fx_Dracmon_Attack_Projectile_Hit.webp"
  },
  "duramon": {
    "hit": "Fx_Duramon_Attack_Hit.webp"
  },
  "durandamon": {
    "hit": "Fx_Durandamon_Attack_Hit.webp"
  },
  "espimon": {
    "projectile": "Fx_Espimon_Attack_Projectile.webp",
    "hit": "Fx_Espimon_Attack_Projectile_Hit.webp"
  },
  "etemon": {
    "projectile": "Fx_Etemon_Attack_Projectile.webp"
  },
  "flamedramon": {
    "projectile": "Fx_Flamedramon_attack_Projceile.webp",
    "hit": "Fx_Flamedramon_attack_Projceile_Hit.webp"
  },
  "flarerizamon": {
    "hit": "Fx_Flarelizamon_Attack_Hit.webp"
  },
  "flymon": {
    "projectile": "Fx_Flymon_Attack_Projectile.webp"
  },
  "frigimon": {
    "hit": "Fx_Frigimon_Attack_Hit.webp"
  },
  "fumamon": {
    "hit": "Fx_Fumamon_Attack_Hit.webp"
  },
  "gabumon": {
    "hit": "Fx_Gabumon_Attack_Hit.webp"
  },
  "gallantmon": {
    "projectile": "Fx_Gallantmon_Attack_Projectile_1.webp",
    "hit": "Fx_Gallantmon_Attack_Projectile_Hit.webp"
  },
  "gargomon": {
    "hit": "Fx_Gargomon_Attack_Hit.webp"
  },
  "garudamon": {
    "projectile": "Fx_Garudamon_Attack_Projectile.webp",
    "hit": "Fx_Garudamon_Attack_Projectile_Hit.webp"
  },
  "garurumon": {
    "hit": "Fx_Garurumon_Attack_Hit.webp"
  },
  "gatomon": {
    "hit": "Fx_Gatomon_Attack_Hit.webp"
  },
  "gekomon": {
    "hit": "Fx_Gekomon_Attack_Hit.webp",
    "projectile": "Fx_Gekomon_Attack_Projectile.webp"
  },
  "gesomon": {
    "projectile": "Fx_Gesomon_Projectile.webp",
    "hit": "Fx_Gesomon_Projectile_Hit.webp"
  },
  "ghostmon": {
    "hit": "Fx_Ghostmon_Attack_Hit.webp",
    "projectile": "Fx_Ghostmon_Projectile.webp"
  },
  "gigadramon": {
    "projectile": "Fx_Gigadramon_Projectile.webp"
  },
  "gomamon": {
    "hit": "Fx_Gomamon_Attack_Hit_A.webp",
    "projectile": "Fx_Gomamon_Attack_Projectile.webp"
  },
  "greymon": {
    "hit": "Fx_Greymon_Attack_Projectile_Hit.webp"
  },
  "growlmon": {
    "projectile": "Fx_Growlmon_Attack_Projectile.webp",
    "hit": "Fx_Growlmon_Attack_Projectile_Hit.webp"
  },
  "guardromon": {
    "hit": "Fx_Guardromon_Attack_Projectile_Hit.webp",
    "projectile": "Fx_Guardromon_Projectile.webp"
  },
  "guilmon": {
    "projectile": "Fx_Guilmon_Attack_Projectile.webp",
    "hit": "Fx_Guilmon_Attack_Projectile_Hit.webp"
  },
  "guardromongold": {
    "projectile": "Fx_Guradromon_Gold_Projectile.webp"
  },
  "hagurumon": {
    "projectile": "Fx_Hagurumon_Attack_Projectile.webp"
  },
  "halsemon": {
    "projectile": "Fx_Halsemonon_Attack_Projectile.webp"
  },
  "hawkmon": {
    "projectile": "Fx_Hawkmon_Attack_Projectile.webp",
    "hit": "Fx_Hawkmon_Attack_Projectile_Hit.webp"
  },
  "heavyleomon": {
    "hit": "Fx_HeavyLeomon_Attack_Hit.webp"
  },
  "herculeskabuterimon": {
    "hit": "Fx_HerculesKabuterimon_Attack_Hit.webp"
  },
  "hicommandramon": {
    "projectile": "Fx_Hi-Commandramon_Attack_Projectile.webp",
    "hit": "Fx_Hi-Commandramon_Attack_Projectile_Hit.webp"
  },
  "hiandromon": {
    "projectile": "Fx_HiAndromon_Attack_Projectile.webp",
    "hit": "Fx_HiAndromon_Attack_Projectile_Hit.webp"
  },
  "hippogryphonmon": {
    "projectile": "Fx_HippoGryphonmon_Attack_Projectile.webp",
    "hit": "Fx_HippoGryphonmon_Attack_Projectile_Hit.webp"
  },
  "hoverespimon": {
    "projectile": "Fx_HoverEspimon_Attack_Projectile.webp",
    "hit": "Fx_HoverEspimon_Attack_Projectile_Hit.webp"
  },
  "hudiemon": {
    "projectile": "Fx_Hudiemon_Attack_Projectile.webp"
  },
  "hydramon": {
    "projectile": "Fx_Hydramon_Attack_Projectile.webp",
    "hit": "Fx_Hydramon_Attack_Projectile_Hit.webp"
  },
  "icemon": {
    "projectile": "Fx_Icemon_Attack_Projectile.webp",
    "hit": "Fx_Icemon_Attack_Projectile_Hit.webp"
  },
  "ikkakumon": {
    "hit": "Fx_Ikkakumon_Attack_Hit.webp",
    "projectile": "Fx_Ikkakumon_Attack_Projectile.webp"
  },
  "imperialdramondragonmode": {
    "projectile": "Fx_Imperialdramon_DragonMode_Attack_Projectile.webp",
    "hit": "Fx_Imperialdramon_DragonMode_Attack_Projectile_Hit.webp"
  },
  "imperialdramonfightermode": {
    "hit": "Fx_Imperialdramon_FighterMode_Attack_Hit.webp"
  },
  "jagamon": {
    "projectile": "Fx_Jagamon_Attack_Projectile.webp",
    "hit": "Fx_Jagamon_Attack_Projectile_Hit.webp"
  },
  "jazardmon": {
    "projectile": "Fx_Jazardmon_Attack_Projectile.webp",
    "hit": "Fx_Jazardmon_Attack_Projectile_Hit.webp"
  },
  "jazarichmon": {
    "projectile": "Fx_Jazarichmon_Attack_Projectile.webp",
    "hit": "Fx_Jazarichmon_Attack_Projectile_Hit.webp"
  },
  "kabuterimon": {
    "projectile": "Fx_Kabuterimon_Projectile_Attack.webp",
    "hit": "Fx_Kabuterimon_Projectile_Attack_Hit.webp"
  },
  "keramon": {
    "projectile": "Fx_Keramon_Attack_Projectile.webp"
  },
  "kiwimon": {
    "hit": "Fx_Kiwimon_Attack_Hit.webp",
    "projectile": "Fx_Kiwimon_Attack_Projectile.webp"
  },
  "kokatorimon": {
    "projectile": "Fx_Kokatorimon_Attack_Projectile.webp",
    "hit": "Fx_Kokatorimon_Attack_Projectile_Hit.webp"
  },
  "koromon": {
    "projectile": "Fx_Koromon_Attack_Projectile.webp",
    "hit": "Fx_Koromon_Attack_Projectile_Hit.webp"
  },
  "kyubimon": {
    "projectile": "Fx_Kyubimon_Attack_Projectile.webp",
    "hit": "Fx_Kyubimon_Attack_Projectile_Hit_A.webp"
  },
  "kyukimon": {
    "hit": "Fx_Kyukimon_Attack_Hit.webp"
  },
  "ladydevimon": {
    "hit": "Fx_LadyDevimon_Attack_Hit.webp",
    "projectile": "Fx_LadyDevimon_Projectile.webp"
  },
  "lalamon": {
    "projectile": "Fx_Lalamon_Attack_Projectile.webp",
    "hit": "Fx_Lalamon_Attack_Projectile_Hit.webp"
  },
  "lavogaritamon": {
    "projectile": "Fx_Lavogaritamon_Attack_Projectile.webp",
    "hit": "Fx_Lavogaritamon_Attack_Projectile_Hit.webp"
  },
  "leomon": {
    "projectile": "Fx_Leomon_Attack_Projectile.webp"
  },
  "lilamon": {
    "projectile": "Fx_Lilamon_Attack_Projectile.webp",
    "hit": "Fx_Lilamon_Attack_Projectile_Hit.webp"
  },
  "lillymon": {
    "projectile": "Fx_Lillymon_Attack_Projectile.webp",
    "hit": "Fx_Lillymon_Attack_Projectile_Hit.webp"
  },
  "machinedramon": {
    "projectile": "Fx_Machinedramon_Attack_Projectile.webp",
    "hit": "Fx_Machinedramon_Attack_Projectile_Hit.webp"
  },
  "machmon": {
    "projectile": "Fx_Machmon_Attack_Projectile.webp"
  },
  "madleomon": {
    "projectile": "Fx_Madleomon_Attack_Projectile.webp",
    "hit": "Fx_Madleomon_Attack_Projectile_Hit.webp"
  },
  "magnaangemon": {
    "hit": "Fx_MagnaAngemon_Attack_Hit.webp"
  },
  "magnadramon": {
    "projectile": "Fx_Magnadramon_Attack_Projectile.webp",
    "hit": "Fx_Magnadramon_Attack_Projectile_Hit.webp"
  },
  "mammothmon": {
    "hit": "Fx_Mammothmon_Attack_Hit.webp"
  },
  "marinbullmon": {
    "projectile": "Fx_MarineBullmon_Attack_Projectile.webp",
    "hit": "Fx_MarineBullmon_Attack_Projectile_Hit.webp"
  },
  "megagargomon": {
    "projectile": "Fx_MegaGargomon_Attack_Projectile_A.webp",
    "hit": "Fx_MegaGargomon_Attack_Projectile_Hit_A.webp"
  },
  "megakabuterimon": {
    "projectile": "Fx_MegaKabuterimon_Attack_Projectile.webp",
    "hit": "Fx_MegaKabuterimon_Attack_Projectile_Hit.webp"
  },
  "megaseadramon": {
    "projectile": "Fx_MegaSeadramon_Attack_Projectile.webp",
    "hit": "Fx_MegaSeadramon_Attack_Projectile_Hit_A.webp"
  },
  "mekanorimon": {
    "projectile": "Fx_Mekanorimon_Attack_Projectile.webp",
    "hit": "Fx_Mekanorimon_Attack_Projectile_Hit.webp"
  },
  "meramon": {
    "hit": "Fx_Meramon_Attack_Hit.webp"
  },
  "metalgarurumon": {
    "hit": "Fx_MetalGarurumon_Attack_Hit.webp"
  },
  "metalgreymon": {
    "projectile": "Fx_MetalGreymon_Attack_Projectile.webp",
    "hit": "Fx_MetalGreymon_Attack_Projectile_Hit.webp"
  },
  "metalseadramon": {
    "hit": "Fx_MetalSeadramon_Attack_Hit.webp"
  },
  "meteormon": {
    "projectile": "Fx_Meteormon_Attack_Projectile.webp",
    "hit": "Fx_Meteormon_Attack_Projectile_Hit.webp"
  },
  "minomon": {
    "projectile": "Fx_Minomon_Attack_Projectile.webp"
  },
  "missimon": {
    "hit": "Fx_Missimon_Attack_Hit.webp"
  },
  "mojyamon": {
    "projectile": "Fx_Mojyamon_Attack_Projectile.webp"
  },
  "monzaemon": {
    "projectile": "Fx_Monzaemon_Attack_Projectile.webp",
    "hit": "Fx_Monzaemon_Attack_Projectile_Hit.webp"
  },
  "mushroomon": {
    "projectile": "Fx_Mushroomon_Attack_Projectile.webp"
  },
  "myotismon": {
    "projectile": "Fx_Myotismon_Attack_Projectile.webp",
    "hit": "Fx_Myotismon_Attack_Projectile_Hit.webp"
  },
  "nefertimon": {
    "projectile": "Fx_Nefertimon_attack_Projceile.webp"
  },
  "numemon": {
    "hit": "Fx_Numemon_Attack_Hit.webp",
    "projectile": "Fx_Numemon_Projectile.webp"
  },
  "nyokimon": {
    "projectile": "Fx_Nyokimon_Attack_Projectile.webp",
    "hit": "Fx_Nyokimon_Attack_Projectile_Hit.webp"
  },
  "oboromon": {
    "hit": "Fx_Oboromon_Attack_Hit.webp"
  },
  "octmon": {
    "projectile": "Fx_Octomon_Projectile.webp"
  },
  "otamamon": {
    "hit": "Fx_Otamamon_Attack_Hit.webp",
    "projectile": "Fx_Otamamon_Attack_Projectile.webp"
  },
  "pagumon": {
    "projectile": "Fx_Pagumon_Attack_Projectile.webp",
    "hit": "Fx_Pagumon_Attack_Projectile_Hit.webp"
  },
  "paildramon": {
    "hit": "Fx_Paildramon_Attack_Hit.webp"
  },
  "palmon": {
    "hit": "Fx_Palmon_Attack_Hit_A.webp"
  },
  "parrotmon": {
    "hit": "Fx_Parrotmon_Attack_Hit.webp"
  },
  "patamon": {
    "projectile": "Fx_Patamon_Attack_Projcetile.webp",
    "hit": "Fx_Patamon_Attack_Projcetile_Hit.webp"
  },
  "pegasusmon": {
    "projectile": "Fx_Pegasusmon_attack_Projceile.webp",
    "hit": "Fx_Pegasusmon_attack_Projceile_Hit.webp"
  },
  "petermon": {
    "projectile": "Fx_Petermon_Attack_Projectile.webp",
    "hit": "Fx_Petermon_Attack_Projectile_Hit.webp"
  },
  "phoenixmon": {
    "projectile": "Fx_Phoenixmon_Attack_Projectile.webp",
    "hit": "Fx_Phoenixmon_Attack_Projectile_Hit.webp"
  },
  "demidevilmon": {
    "projectile": "Fx_Picodevilmon_Attack_Projectile.webp"
  },
  "piedmon": {
    "projectile": "Fx_Piedmon_Attack_Projectile.webp",
    "hit": "Fx_Piedmon_Attack_Projectile_Hit.webp"
  },
  "pinamon": {
    "projectile": "Fx_Pinamon_Attack_Projectile.webp",
    "hit": "Fx_Pinamon_Attack_Projectile_Hit.webp"
  },
  "piximon": {
    "projectile": "Fx_Piximon_Projectile.webp"
  },
  "polarbearmon": {
    "projectile": "Fx_PolarBearmon_Attack_Projectile.webp",
    "hit": "Fx_PolarBearmon_Attack_Projectile_Hit.webp"
  },
  "porcupamon": {
    "projectile": "Fx_Porcupamon_Attack_Projectile.webp"
  },
  "poromon": {
    "projectile": "Fx_Poromon_Attack_Projectile.webp",
    "hit": "Fx_Poromon_Attack_Projectile_Hit.webp"
  },
  "pumpkinmon": {
    "projectile": "Fx_Pumpkinmon_Attack_Projectile.webp"
  },
  "putimon": {
    "projectile": "Fx_Puttimon_Attack_Projectile.webp",
    "hit": "Fx_Puttimon_Attack_Projectile_Hit.webp"
  },
  "raijiludomon": {
    "projectile": "Fx_RaijiLudomon_Attack_Projectile.webp",
    "hit": "Fx_RaijiLudomon_Attack_Projectile_Hit.webp"
  },
  "rapidmon": {
    "projectile": "Fx_Rapidmon_Attack_Projectile.webp",
    "hit": "Fx_Rapidmon_Attack_Projectile_Hit.webp"
  },
  "raremon": {
    "projectile": "Fx_Raremon_Attack_Projectile.webp",
    "hit": "Fx_Raremon_Attack_Projectile_Hit.webp"
  },
  "relemon": {
    "projectile": "Fx_Relemon_Attack_Projectile.webp",
    "hit": "Fx_Relemon_Attack_Projectile_Hit.webp"
  },
  "renamon": {
    "projectile": "Fx_Renamon_Attack_Projectile.webp",
    "hit": "Fx_Renamon_Attack_Projectile_Hit.webp"
  },
  "roachmon": {
    "projectile": "Fx_Roachmon_Attack_Projectile_0.webp"
  },
  "rosemon": {
    "hit": "Fx_Rosemon_Attack_Hit.webp"
  },
  "sakuyamon": {
    "projectile": "Fx_Sakuyamon_Attack_Projectile_Add.webp",
    "hit": "Fx_Sakuyamon_Attack_Projectile_Hit.webp"
  },
  "salamon": {
    "projectile": "Fx_Salamon_Attack_Projectile_0.webp",
    "hit": "Fx_Salamon_Attack_Projectile_Hit.webp"
  },
  "sangomon": {
    "projectile": "Fx_Sangomon_Attack_Projectile.webp"
  },
  "scorpiomon": {
    "projectile": "Fx_Scorpiomon_Attack_Projectile.webp"
  },
  "seadramon": {
    "projectile": "Fx_Seadramon_Attack_Projectile.webp",
    "hit": "Fx_Seadramon_Attack_Projectile_Hit.webp"
  },
  "seraphimon": {
    "projectile": "Fx_Seraphimon_Attack_Projectile.webp",
    "hit": "Fx_Seraphimon_Attack_Projectile_Hit.webp"
  },
  "shakkoumon": {
    "hit": "Fx_Shakkoumon_Attack_Hit.webp"
  },
  "shellmon": {
    "projectile": "Fx_Shellmon_Attack_Projectile.webp"
  },
  "shogungekomon": {
    "hit": "Fx_ShogunGekomon_Attack_Hit.webp",
    "projectile": "Fx_ShogunGekomon_Attack_Projectile.webp"
  },
  "silphymon": {
    "projectile": "Fx_Silphymon_Attack_Projectile.webp",
    "hit": "Fx_Silphymon_Attack_Projectile_Hit.webp"
  },
  "sistermonciel": {
    "hit": "Fx_Sistermon_Ciel_Attack_Hit.webp"
  },
  "sistermonnoir": {
    "hit": "Fx_Sistermon_Noir_Attack_Hit_A.webp"
  },
  "skadimon": {
    "hit": "Fx_Skadimon_Attack_Hit_B.webp"
  },
  "skullknightmon": {
    "hit": "Fx_SkullKnightmon_Attack_Hit.webp"
  },
  "slashangemon": {
    "projectile": "Fx_SlashAngemon_Projectile.webp",
    "hit": "Fx_SlashAngemon_Projectile_Hit.webp"
  },
  "solarmon": {
    "projectile": "Fx_Solarmon_Attack_Projectile.webp"
  },
  "starmon": {
    "projectile": "Fx_Starmon_Attack_Projectile.webp"
  },
  "stingmon": {
    "hit": "Fx_Stingmon_Attack_Hit_1.webp"
  },
  "sunflowmon": {
    "projectile": "Fx_Sunflowmon_Attack_Projectile.webp",
    "hit": "Fx_Sunflowmon_Attack_Projectile_Hit.webp"
  },
  "tankdramon": {
    "hit": "Fx_Tankdramon_Attack_Projectile_Hit.webp"
  },
  "tankmon": {
    "projectile": "Fx_Tankmon_Attack_Projectile.webp"
  },
  "taomon": {
    "projectile": "Fx_Taomon_Attack_Projectile.webp",
    "hit": "Fx_Taomon_Attack_Projectile_Hit.webp"
  },
  "tentomon": {
    "hit": "Fx_Tentomon_Attack_Hit.webp"
  },
  "terriermon": {
    "projectile": "Fx_Terriermon_Attack_Projectile.webp",
    "hit": "Fx_Terriermon_Attack_Projectile_Hit.webp"
  },
  "tialudomon": {
    "projectile": "Fx_TiaLudomon_Attack_Projectile.webp",
    "hit": "Fx_TiaLudomon_Attack_Projectile_Hit.webp"
  },
  "tobiumon": {
    "projectile": "Fx_Tobiumon_Attack_Projectile.webp",
    "hit": "Fx_Tobiumon_Attack_Projectile_Hit.webp"
  },
  "togemon": {
    "projectile": "Fx_Togemon_Attack_Projectile.webp",
    "hit": "Fx_Togemon_Attack_Projectile_Hit.webp"
  },
  "tortomon": {
    "projectile": "Fx_Tortomon_Attack_Projectile.webp"
  },
  "troopmon": {
    "hit": "Fx_Troopmon_Attack_Hit.webp"
  },
  "tumblemon": {
    "projectile": "Fx_Tumblemon_Attack_Projectile.webp",
    "hit": "Fx_Tumblemon_Attack_Projectile_Hit.webp"
  },
  "tuskmon": {
    "hit": "Fx_Tuskmon_Attack_Hit.webp"
  },
  "tyrannomon": {
    "projectile": "Fx_Tyrannomon_Attack_Projectile.webp",
    "hit": "Fx_Tyrannomon_Attack_Projectile_Hit.webp"
  },
  "unimon": {
    "projectile": "Fx_Unimon_Attack_Projectile.webp",
    "hit": "Fx_Unimon_Attack_Projectile_Hit.webp"
  },
  "valkyrimon": {
    "projectile": "Fx_Valkyrimon_Attack_Projectile.webp",
    "hit": "Fx_Valkyrimon_Attack_Projectile_Hit.webp"
  },
  "vikemon": {
    "hit": "Fx_Vikemon_Attack_Hit_1.webp",
    "projectile": "Fx_Vikemon_Attack_Projectile_0.webp"
  },
  "vilemon": {
    "projectile": "Fx_Vilemon_Projectile.webp"
  },
  "viximon": {
    "hit": "Fx_Viximon_Attack_Hit.webp"
  },
  "wargreymon": {
    "projectile": "Fx_WarGreymon_Attack_Projectile.webp",
    "hit": "Fx_WarGreymon_Attack_Projectile_Hit.webp"
  },
  "wargrowlmon": {
    "projectile": "Fx_WarGrowlmon_Attack_Projectile_1.webp",
    "hit": "Fx_WarGrowlmon_Attack_Projectile_Hit.webp"
  },
  "warumonzaemon": {
    "projectile": "Fx_WaruMonzaemon_Projectile.webp"
  },
  "weregarurumon": {
    "hit": "Fx_WereGarurumon_Attack_Hit.webp"
  },
  "wingdramon": {
    "projectile": "Fx_Wingdramon_Attack_Projectile.webp",
    "hit": "Fx_Wingdramon_Attack_Projectile_Hit.webp"
  },
  "wormmon": {
    "projectile": "Fx_Wormmon_Attack_Projectile.webp",
    "hit": "Fx_Wormmon_Attack_Projectile_Hit.webp"
  },
  "yakiimon": {
    "hit": "Fx_Yakiimon_Attack_Hit.webp"
  },
  "youkomon": {
    "projectile": "Fx_Youkomon_Attack_Projectile.webp",
    "hit": "Fx_Youkomon_Attack_Projectile_Hit_A.webp"
  },
  "yukimibotamon": {
    "projectile": "Fx_Yukimibotamon_Attack_Projectile.webp",
    "hit": "Fx_Yukimibotamon_Attack_Projectile_Hit.webp"
  },
  "zubaeagermon": {
    "hit": "Fx_ZubaEagermon_Attack_Hit.webp"
  },
  "zudomon": {
    "hit": "Fx_Zudomon_Attack_Hit_A.webp",
    "projectile": "Fx_Zudomon_Attack_Projectile.webp"
  },
  "alphamon": {
    "projectile": "Fx_Gallantmon_Attack_Projectile_1.webp",
    "hit": "Fx_Alphamon_Attack_Hit.webp"
  },
  "megadramon": {
    "projectile": "Fx_Gigadramon_Projectile.webp",
    "hit": "Fx_MetalGreymon_Attack_Projectile_Hit.webp"
  },
  "blackagumon": {
    "projectile": "Fx_Agumon_Attack_Projectile.webp",
    "hit": "Fx_Agumon_Attack_Projectile_Hit.webp",
    "tintFilter": "hue-rotate(245deg) saturate(1.25) brightness(0.88)"
  },
  "darktyrannomon": {
    "projectile": "Fx_Tyrannomon_Attack_Projectile.webp",
    "hit": "Fx_Tyrannomon_Attack_Projectile_Hit.webp",
    "tintFilter": "hue-rotate(235deg) saturate(1.2) brightness(0.86)"
  },
  "blackwargreymon": {
    "projectile": "Fx_WarGreymon_Attack_Projectile.webp",
    "hit": "Fx_WarGreymon_Attack_Projectile_Hit.webp",
    "tintFilter": "hue-rotate(235deg) saturate(1.25) brightness(0.84)"
  },
  "blackguilmon": {
    "projectile": "Fx_Guilmon_Attack_Projectile.webp",
    "hit": "Fx_Guilmon_Attack_Projectile_Hit.webp",
    "tintFilter": "hue-rotate(245deg) saturate(1.3) brightness(0.86)"
  },
  "growlmonorange": {
    "projectile": "Fx_Growlmon_Attack_Projectile.webp",
    "hit": "Fx_Growlmon_Attack_Projectile_Hit.webp"
  },
  "blackmegalogrowmon": {
    "projectile": "Fx_WarGrowlmon_Attack_Projectile_1.webp",
    "hit": "Fx_WarGrowlmon_Attack_Projectile_Hit.webp",
    "tintFilter": "hue-rotate(230deg) saturate(1.2) brightness(0.85)"
  },
  "chaosdukemon": {
    "projectile": "Fx_Gallantmon_Attack_Projectile_1.webp",
    "hit": "Fx_Gallantmon_Attack_Projectile_Hit.webp",
    "tintFilter": "hue-rotate(115deg) saturate(1.3) brightness(0.88)"
  },
  "psychemon": {
    "projectile": "Fx_Relemon_Attack_Projectile.webp",
    "hit": "Fx_Gabumon_Attack_Hit.webp",
    "tintFilter": "hue-rotate(95deg) saturate(1.4)"
  },
  "saberdramon": {
    "projectile": "Fx_Birdramon_Attack_Projectile.webp",
    "hit": "Fx_Birdramon_Attack_Projectile_Hit.webp",
    "tintFilter": "hue-rotate(245deg) saturate(1.2) brightness(0.85)"
  },
  "tsukaimon": {
    "projectile": "Fx_Patamon_Attack_Projcetile.webp",
    "hit": "Fx_Patamon_Attack_Projcetile_Hit.webp",
    "tintFilter": "hue-rotate(230deg) saturate(1.25) brightness(0.88)"
  },
  "mikemon": {
    "projectile": "Fx_Battle_Slash_A_Normal.webp",
    "hit": "Fx_Gatomon_Attack_Hit.webp"
  },
  "blacktailmon": {
    "projectile": "Fx_Battle_Slash_A_Dark.webp",
    "hit": "Fx_Gatomon_Attack_Hit.webp",
    "tintFilter": "hue-rotate(220deg) brightness(0.86)"
  },
  "redvegiemon": {
    "projectile": "Sheet_Fire1.webp",
    "hit": "Fx_Greymon_Attack_Projectile_Hit.webp"
  },
  "doumon": {
    "projectile": "Fx_Taomon_Attack_Projectile.webp",
    "hit": "Fx_Taomon_Attack_Projectile_Hit.webp",
    "tintFilter": "hue-rotate(210deg) brightness(0.88)"
  },
  "kuzuhamon": {
    "projectile": "Fx_Sakuyamon_Attack_Projectile_B.webp",
    "hit": "Fx_Sakuyamon_Attack_Projectile_Hit_B.webp"
  },
  "veemon": {
    "projectile": "Exveemon_Attack_Projectile.webp",
    "hit": "Fx_Battle_Hit_A_Blue.webp"
  },
  "magnamon": {
    "projectile": "Fx_Flamedramon_attack_Projceile.webp",
    "hit": "Fx_Alphamon_Attack_Hit.webp"
  },
  "zubamon": {
    "projectile": "Fx_Gallantmon_Attack_Projectile_1.webp",
    "hit": "Fx_ZubaEagermon_Attack_Hit.webp"
  },
  "kokuwamon": {
    "projectile": "Sheet_Electricity02.webp",
    "hit": "Fx_Tentomon_Attack_Hit.webp"
  },
  "kuwagamon": {
    "projectile": "Fx_Battle_Slash_A_Normal.webp",
    "hit": "Fx_Kabuterimon_Projectile_Attack_Hit.webp"
  },
  "okuwamon": {
    "projectile": "Fx_Battle_Slash_A_Normal.webp",
    "hit": "Fx_HerculesKabuterimon_Attack_Hit.webp"
  },
  "kokabuterimon": {
    "projectile": "Fx_Kabuterimon_Projectile_Attack.webp",
    "hit": "Fx_Kabuterimon_Projectile_Attack_Hit.webp"
  },
  "devimon": {
    "projectile": "Fx_Bakemon_Attack_Projectile.webp",
    "hit": "Fx_LadyDevimon_Attack_Hit.webp"
  },
  "devidramon": {
    "projectile": "Fx_Bakemon_Attack_Projectile.webp",
    "hit": "Fx_Member_AT_Hit_Dark_0.webp"
  },
  "malomyotismon": {
    "projectile": "Fx_Myotismon_Attack_Projectile.webp",
    "hit": "Fx_Armageddemon_Attack_Projectile_Hit.webp",
    "tintFilter": "hue-rotate(30deg) saturate(1.2)"
  },
  "phantomon": {
    "projectile": "Fx_Ghostmon_Projectile.webp",
    "hit": "Fx_Ghostmon_Attack_Hit.webp",
    "tintFilter": "hue-rotate(180deg) brightness(0.9)"
  },
  "knightmon": {
    "projectile": "Fx_Battle_Slash_A_Blue.webp",
    "hit": "Fx_Durandamon_Attack_Hit.webp"
  },
  "gladimon": {
    "projectile": "Fx_Battle_Thrust_A_Blue.webp",
    "hit": "Fx_Member_AT_Hit_Slash_0.webp"
  },
  "apollomon": {
    "projectile": "Fx_WarGreymon_Adventure_Attack_Projectile.webp",
    "hit": "Fx_WarGreymon_Adventure_Attack_Projectile_Hit.webp"
  },
  "dianamon": {
    "projectile": "Fx_Vikemon_Attack_Projectile_0.webp",
    "hit": "Fx_Vikemon_Attack_Hit_1.webp"
  },
  "minervamon": {
    "projectile": "Fx_Gallantmon_Attack_Projectile_2.webp",
    "hit": "Fx_Duramon_Attack_Hit.webp"
  },
  "apocalymon": {
    "projectile": "Fx_Armageddemon_Attack_Projectile.webp",
    "hit": "Fx_Armageddemon_Attack_Projectile_Hit.webp"
  },
  "infermon": {
    "projectile": "Fx_Keramon_Attack_Projectile.webp",
    "hit": "Fx_Armageddemon_Attack_Projectile_Hit.webp"
  },
  "lavorvomon": {
    "projectile": "Fx_Lavogaritamon_Attack_Projectile.webp",
    "hit": "Fx_Lavogaritamon_Attack_Projectile_Hit.webp"
  },
  "shoutmon": {
    "projectile": "Sheet_Fire1.webp",
    "hit": "Fx_Flarelizamon_Attack_Hit.webp"
  },
  "gazimon": {
    "projectile": "Sheet_Electricity03.webp",
    "hit": "Fx_Member_AT_Hit_Dark_0.webp"
  },
  "aegiomon": {
    "projectile": "Sheet_Electricity01.webp",
    "hit": "Fx_Member_AT_Hit_Lightning_0.webp"
  },
  "aegiochusmon": {
    "projectile": "Sheet_Electricity02.webp",
    "hit": "Fx_Member_AT_Hit_Lightning_1.webp"
  },
  "clockmon": {
    "projectile": "Fx_Solarmon_Attack_Projectile.webp",
    "hit": "Fx_Andromon_Attack_Projceile_Hit.webp"
  },
  "crabmon": {
    "projectile": "Fx_Bukamon_Attack_Projectile.webp",
    "hit": "Fx_Ikkakumon_Attack_Hit.webp"
  },
  "ebidramon": {
    "projectile": "Fx_Gesomon_Projectile.webp",
    "hit": "Fx_Gesomon_Projectile_Hit.webp"
  },
  "syakomon": {
    "projectile": "Fx_Sangomon_Attack_Projectile.webp",
    "hit": "Fx_Member_AT_Hit_Water.webp"
  },
  "gizamon": {
    "projectile": "Fx_Tobiumon_Attack_Projectile.webp",
    "hit": "Fx_Seadramon_Attack_Projectile_Hit.webp"
  },
  "gekkomon": {
    "projectile": "Fx_Gekomon_Attack_Projectile.webp",
    "hit": "Fx_Gekomon_Attack_Hit.webp"
  },
  "pristimon": {
    "projectile": "Fx_Koromon_Attack_Projectile.webp",
    "hit": "Fx_Pinamon_Attack_Projectile_Hit.webp"
  },
  "armadillomon": {
    "projectile": "Fx_Tumblemon_Attack_Projectile.webp",
    "hit": "Fx_Ankylomon_Attack_Hit.webp"
  },
  "gotsumon": {
    "projectile": "Fx_Meteormon_Attack_Projectile.webp",
    "hit": "Fx_Ankylomon_Attack_Hit.webp"
  },
  "golemon": {
    "projectile": "Fx_Tumblemon_Attack_Projectile.webp",
    "hit": "Fx_Flarelizamon_Attack_Hit.webp"
  },
  "ludomon": {
    "projectile": "Fx_TiaLudomon_Attack_Projectile.webp",
    "hit": "Fx_TiaLudomon_Attack_Projectile_Hit.webp"
  },
  "monochromon": {
    "projectile": "Fx_Tyrannomon_Attack_Projectile.webp",
    "hit": "Fx_Tyrannomon_Attack_Projectile_Hit.webp"
  },
  "triceramon": {
    "projectile": "Fx_Growlmon_Attack_Projectile.webp",
    "hit": "Fx_Ankylomon_Attack_Hit.webp"
  },
  "kimeramon": {
    "projectile": "Fx_MetalGreymon_Attack_Projectile.webp",
    "hit": "Fx_Lavogaritamon_Attack_Projectile_Hit.webp"
  },
  "loaderliomon": {
    "projectile": "Fx_Leomon_Attack_Projectile.webp",
    "hit": "Fx_HeavyLeomon_Attack_Hit.webp"
  },
  "woodmon": {
    "projectile": "Fx_Cherrymon_Attack_Projectile.webp",
    "hit": "Fx_Palmon_Attack_Hit_B.webp"
  },
  "puppetmon": {
    "projectile": "Fx_Guardromon_Projectile.webp",
    "hit": "Fx_Zudomon_Attack_Hit_A.webp"
  },
  "garbagemon": {
    "projectile": "Fx_Numemon_Projectile.webp",
    "hit": "Fx_Numemon_Attack_Hit.webp"
  },
  "kodokugumon": {
    "projectile": "Fx_Mushroomon_Attack_Projectile.webp",
    "hit": "Fx_Dokugumon_Attack_Hit.webp"
  },
  "atratusmon": {
    "projectile": "Fx_Bakemon_Attack_Projectile.webp",
    "hit": "Fx_SkullKnightmon_Attack_Hit.webp"
  },
  "murasamemon": {
    "projectile": "Fx_Battle_Slash_A_Dark.webp",
    "hit": "Fx_Oboromon_Attack_Hit.webp"
  },
  "chiropmon": {
    "projectile": "Fx_Picodevilmon_Attack_Projectile.webp",
    "hit": "Fx_Myotismon_Attack_Projectile_Hit.webp"
  },
  "botamon": {
    "projectile": "Fx_Koromon_Attack_Projectile.webp",
    "hit": "Fx_Koromon_Attack_Projectile_Hit.webp"
  },
  "punimon": {
    "projectile": "Fx_Bukamon_Attack_Projectile.webp",
    "hit": "Fx_Member_AT_Hit_Normal.webp"
  },
  "pabumon": {
    "projectile": "Fx_Budmon_Attack_Projectile.webp",
    "hit": "Fx_Wormmon_Attack_Projectile_Hit.webp"
  },
  "yuramon": {
    "projectile": "Fx_Nyokimon_Attack_Projectile.webp",
    "hit": "Fx_Nyokimon_Attack_Projectile_Hit.webp"
  },
  "pichimon": {
    "projectile": "Fx_Bukamon_Attack_Projectile.webp",
    "hit": "Fx_Bukamon_Attack_Hit.webp"
  },
  "poyomon": {
    "projectile": "Fx_Patamon_Attack_Projcetile.webp",
    "hit": "Fx_Patamon_Attack_Projcetile_Hit.webp"
  },
  "leafmon": {
    "projectile": "Fx_Minomon_Attack_Projectile.webp",
    "hit": "Fx_Wormmon_Attack_Projectile_Hit.webp"
  },
  "pururumon": {
    "projectile": "Fx_Poromon_Attack_Projectile.webp",
    "hit": "Fx_Poromon_Attack_Projectile_Hit.webp"
  },
  "tsubumon": {
    "projectile": "Fx_Tumblemon_Attack_Projectile.webp",
    "hit": "Fx_Tumblemon_Attack_Projectile_Hit.webp"
  },
  "jyarimon": {
    "projectile": "Fx_Chibomon_Attack_Projectile.webp",
    "hit": "Fx_Guilmon_Attack_Projectile_Hit.webp"
  },
  "zerimon": {
    "projectile": "Fx_Terriermon_Attack_Projectile.webp",
    "hit": "Fx_Terriermon_Attack_Projectile_Hit.webp"
  },
  "kuramon": {
    "projectile": "Fx_Pagumon_Attack_Projectile.webp",
    "hit": "Fx_Pagumon_Attack_Projectile_Hit.webp"
  },
  "pupumon": {
    "projectile": "Fx_Minomon_Attack_Projectile.webp",
    "hit": "Fx_Dokugumon_Attack_Hit.webp"
  },
  "puwamon": {
    "projectile": "Fx_Pinamon_Attack_Projectile.webp",
    "hit": "Fx_Pinamon_Attack_Projectile_Hit.webp"
  },
  "sakumon": {
    "projectile": "Fx_Choromon_Attack_Projectile.webp",
    "hit": "Fx_ZubaEagermon_Attack_Hit.webp"
  },
  "cotsucomon": {
    "projectile": "Fx_Tumblemon_Attack_Projectile.webp",
    "hit": "Fx_Tumblemon_Attack_Projectile_Hit.webp"
  },
  "tsumemon": {
    "projectile": "Fx_Keramon_Attack_Projectile.webp",
    "hit": "Fx_Member_AT_Hit_Dark_0.webp"
  },
  "kakkinmon": {
    "projectile": "Fx_Choromon_Attack_Projectile.webp",
    "hit": "Fx_Choromon_Attack_Projectile_Hit.webp"
  },
  "sakuttomon": {
    "projectile": "Fx_Choromon_Attack_Projectile.webp",
    "hit": "Fx_ZubaEagermon_Attack_Hit.webp"
  },
  "tsunomon": {
    "hit": "Fx_Gabumon_Attack_Hit.webp"
  },
  "yokomon": {
    "projectile": "Fx_Nyokimon_Attack_Projectile.webp",
    "hit": "Fx_Nyokimon_Attack_Projectile_Hit.webp"
  },
  "motimon": {
    "projectile": "Fx_Choromon_Attack_Projectile.webp",
    "hit": "Fx_Tentomon_Attack_Hit.webp"
  },
  "tanemon": {
    "projectile": "Fx_Budmon_Attack_Projectile.webp",
    "hit": "Fx_Palmon_Attack_Hit_A.webp"
  },
  "tokomon": {
    "projectile": "Fx_Patamon_Attack_Projcetile.webp",
    "hit": "Fx_Patamon_Attack_Projcetile_Hit.webp"
  },
  "nyaromon": {
    "projectile": "Fx_Salamon_Attack_Projectile_0.webp",
    "hit": "Fx_Salamon_Attack_Projectile_Hit.webp"
  },
  "upamon": {
    "projectile": "Sheet_Electricity02.webp",
    "hit": "Fx_Ankylomon_Attack_Hit.webp"
  },
  "gigimon": {
    "projectile": "Fx_Guilmon_Attack_Projectile.webp",
    "hit": "Fx_Guilmon_Attack_Projectile_Hit.webp"
  },
  "gummymon": {
    "projectile": "Fx_Terriermon_Attack_Projectile.webp",
    "hit": "Fx_Terriermon_Attack_Projectile_Hit.webp"
  }
};

const AVAILABLE_VFX_FILES = new Set<string>(Object.keys(VFX_SHEETS));

const SKILL_START_BY_ELEMENT: Record<AttackElement, string> = {
  fire: 'Skill_Start_000_A.webp',
  ice: 'Skill_Start_000_D.webp',
  nature: 'Skill_Start_000_D.webp',
  air: 'Skill_Start_000_D.webp',
  holy: 'Skill_Start_000_A.webp',
  dark: 'Skill_Start_000_D.webp',
  weapon: 'Skill_Start_000_A.webp',
  hand: 'Skill_Start_000_A.webp',
  filth: 'Skill_Start_000_D.webp',
  neutral: 'Skill_Start_000_D.webp',
};

const FALLBACK_HIT_BY_ELEMENT: Record<AttackElement, string> = {
  fire: 'Fx_Member_AT_Hit_Fire_0.webp',
  ice: 'Fx_Member_AT_Hit_Water.webp',
  nature: 'Fx_Member_AT_Hit_Poison.webp',
  air: 'Fx_Member_AT_Hit_Lightning_0.webp',
  holy: 'Fx_Member_AT_Hit_Normal.webp',
  dark: 'Fx_Member_AT_Hit_Dark_0.webp',
  weapon: 'Fx_Member_AT_Hit_Slash_0.webp',
  hand: 'Fx_Member_AT_Hit_Normal.webp',
  filth: 'Fx_Numemon_Attack_Hit.webp',
  neutral: 'Fx_Member_AT_Hit_Normal.webp',
};

const FALLBACK_PROJECTILE_BY_ELEMENT: Partial<Record<AttackElement, string>> = {
  fire: 'Sheet_Fire1.webp',
  ice: 'Fx_Member_AT_Trail_Paritcle_Water.webp',
  nature: 'Fx_Member_AT_Trail_Paritcle_Leaf.webp',
  air: 'Sheet_Electricity01.webp',
  holy: 'Fx_Angelwomon_Attack_Projectile.webp',
  dark: 'Sheet_wisp01.webp',
  weapon: 'Fx_Battle_Thrust_A_Blue.webp',
  hand: 'Fx_Battle_Thrust_A_Normal.webp',
  filth: 'Fx_Numemon_Projectile.webp',
  neutral: 'Fx_Battle_Thrust_A_Normal.webp',
};

function resolveAvailableVfx(file: string | undefined): SpriteVfxSheetMeta | undefined {
  if (!file || !AVAILABLE_VFX_FILES.has(file)) return undefined;
  return VFX_SHEETS[file];
}

export function getBattleVfxSheets(
  speciesId: string | undefined,
  spec: AttackVisualSpec,
  isSignature?: boolean
): BattleVfxSheetBundle {
  const normId = (speciesId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const speciesEntry = SPECIES_VFX_FILES[speciesId || ''] || SPECIES_VFX_FILES[normId];
  const el = spec.element || 'neutral';

  if (spec.motion === 'melee') {
    const phys = getPhysicalVfxForSpecies(normId || speciesId, spec.colorHex);
    const physSheet = resolveAvailableVfx(phys.file) || VFX_SHEETS['Fx_Battle_Hit_A_Normal.webp'];

    // Non-signature physical attacks always use the Digimon's color-matched Slash (clawed) or Hit/Thrust (non-clawed)
    if (!isSignature) {
      return {
        hit: physSheet,
        tintFilter: phys.tintFilter,
        glowHex: phys.glowHex,
      };
    }

    // Signature melee moves keep species-specific VFX when present, or fall back cleanly to physical Slash/Hit/Thrust
    const sigHitFile =
      speciesEntry?.hit && AVAILABLE_VFX_FILES.has(speciesEntry.hit) ? speciesEntry.hit : undefined;
    const sigProjFile =
      speciesEntry?.projectile && AVAILABLE_VFX_FILES.has(speciesEntry.projectile)
        ? speciesEntry.projectile
        : undefined;
    const startFile = SKILL_START_BY_ELEMENT[el];

    if (sigHitFile || sigProjFile) {
      return {
        start: resolveAvailableVfx(startFile),
        projectile: resolveAvailableVfx(sigProjFile),
        hit: resolveAvailableVfx(sigHitFile) || physSheet,
        tintFilter: sigHitFile || sigProjFile ? speciesEntry?.tintFilter : phys.tintFilter,
        glowHex: sigHitFile || sigProjFile ? undefined : phys.glowHex,
      };
    }

    return {
      start: resolveAvailableVfx(startFile),
      hit: physSheet,
      tintFilter: phys.tintFilter,
      glowHex: phys.glowHex,
    };
  }

  let hitFile = speciesEntry?.hit && AVAILABLE_VFX_FILES.has(speciesEntry.hit) ? speciesEntry.hit : undefined;
  if (!hitFile) {
    hitFile = FALLBACK_HIT_BY_ELEMENT[el];
  }

  let projFile =
    speciesEntry?.projectile && AVAILABLE_VFX_FILES.has(speciesEntry.projectile)
      ? speciesEntry.projectile
      : undefined;
  if (!projFile) {
    projFile = FALLBACK_PROJECTILE_BY_ELEMENT[el];
  }

  const startFile = isSignature ? SKILL_START_BY_ELEMENT[el] : undefined;

  return {
    start: resolveAvailableVfx(startFile),
    projectile: resolveAvailableVfx(projFile),
    hit: resolveAvailableVfx(hitFile) || VFX_SHEETS['Fx_Battle_Hit_A_Normal.webp'],
    tintFilter: speciesEntry?.tintFilter,
  };
}

export function getPreloadVfxFilesForSpecies(speciesIds: (string | undefined)[]): string[] {
  const files = new Set<string>([
    'Skill_Start_000_A.webp',
    'Skill_Start_000_D.webp',
    'Fx_Battle_Hit_A_Normal.webp',
    'Fx_Battle_Hit_A_Blue.webp',
    'Fx_Battle_Hit_A_Dark.webp',
    'Fx_Battle_Slash_A_Normal.webp',
    'Fx_Battle_Slash_A_Dark.webp',
    'Fx_Battle_Slash_A_Green.webp',
    'Fx_Battle_Slash_A_Blue.webp',
    'Fx_Battle_Thrust_A_Normal.webp',
    'Fx_Battle_Thrust_A_Dark.webp',
    'Fx_Battle_Thrust_A_Blue.webp',
    ...Object.values(FALLBACK_HIT_BY_ELEMENT),
    ...(Object.values(FALLBACK_PROJECTILE_BY_ELEMENT).filter(Boolean) as string[]),
  ]);

  for (const id of speciesIds) {
    if (!id) continue;
    const normId = id.toLowerCase().replace(/[^a-z0-9]/g, '');
    const entry = SPECIES_VFX_FILES[id] || SPECIES_VFX_FILES[normId];
    if (entry?.projectile && AVAILABLE_VFX_FILES.has(entry.projectile)) {
      files.add(entry.projectile);
    }
    if (entry?.hit && AVAILABLE_VFX_FILES.has(entry.hit)) {
      files.add(entry.hit);
    }
  }

  return Array.from(files);
}

const preloadedVfxUrls = new Set<string>();

export function preloadBattleVfxSheets(speciesIds: (string | undefined)[]): void {
  if (typeof Image === 'undefined') return;
  for (const file of getPreloadVfxFilesForSpecies(speciesIds)) {
    const url = `/assets/vfx/${encodeURIComponent(file)}`;
    if (preloadedVfxUrls.has(url)) continue;
    preloadedVfxUrls.add(url);
    const img = new Image();
    img.src = url;
  }
}
