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
  "Exveemon_Attack_Projectile.png": {
    "file": "Exveemon_Attack_Projectile.png",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Exveemon_Attack_Projectile_2.png": {
    "file": "Exveemon_Attack_Projectile_2.png",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Agumon_Attack_Projectile.png": {
    "file": "Fx_Agumon_Attack_Projectile.png",
    "width": 240,
    "height": 240,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Agumon_Attack_Projectile_Hit.png": {
    "file": "Fx_Agumon_Attack_Projectile_Hit.png",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Akatorimon_Attack_Projectile.png": {
    "file": "Fx_Akatorimon_Attack_Projectile.png",
    "width": 100,
    "height": 50,
    "cols": 2,
    "rows": 1,
    "frames": 2
  },
  "Fx_Akatorimon_Attack_Projectile_Hit.png": {
    "file": "Fx_Akatorimon_Attack_Projectile_Hit.png",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Alphamon_Attack_Hit.png": {
    "file": "Fx_Alphamon_Attack_Hit.png",
    "width": 570,
    "height": 570,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Andromon_Attack_Projceile.png": {
    "file": "Fx_Andromon_Attack_Projceile.png",
    "width": 200,
    "height": 200,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Andromon_Attack_Projceile_Hit.png": {
    "file": "Fx_Andromon_Attack_Projceile_Hit.png",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Angelmon_Attack_Hit.png": {
    "file": "Fx_Angelmon_Attack_Hit.png",
    "width": 390,
    "height": 260,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Angelwomon_Attack_Projectile.png": {
    "file": "Fx_Angelwomon_Attack_Projectile.png",
    "width": 390,
    "height": 130,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Angelwomon_Attack_Projectile_Hit.png": {
    "file": "Fx_Angelwomon_Attack_Projectile_Hit.png",
    "width": 390,
    "height": 260,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Ankylomon_Attack_Hit.png": {
    "file": "Fx_Ankylomon_Attack_Hit.png",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Aquilamon_Attack_Projectile.png": {
    "file": "Fx_Aquilamon_Attack_Projectile.png",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Aquilamon_Attack_Projectile_Hit.png": {
    "file": "Fx_Aquilamon_Attack_Projectile_Hit.png",
    "width": 60,
    "height": 60,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Armageddemon_Attack_Projectile.png": {
    "file": "Fx_Armageddemon_Attack_Projectile.png",
    "width": 65,
    "height": 66,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Armageddemon_Attack_Projectile_Hit.png": {
    "file": "Fx_Armageddemon_Attack_Projectile_Hit.png",
    "width": 540,
    "height": 540,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Bakemon_Attack_Projectile.png": {
    "file": "Fx_Bakemon_Attack_Projectile.png",
    "width": 120,
    "height": 120,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Battle_Hit_A_Blue.png": {
    "file": "Fx_Battle_Hit_A_Blue.png",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Hit_A_Dark.png": {
    "file": "Fx_Battle_Hit_A_Dark.png",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Hit_A_Normal.png": {
    "file": "Fx_Battle_Hit_A_Normal.png",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Slash_A_Blue.png": {
    "file": "Fx_Battle_Slash_A_Blue.png",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Slash_A_Dark.png": {
    "file": "Fx_Battle_Slash_A_Dark.png",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Slash_A_Green.png": {
    "file": "Fx_Battle_Slash_A_Green.png",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Slash_A_Normal.png": {
    "file": "Fx_Battle_Slash_A_Normal.png",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Thrust_A_Blue.png": {
    "file": "Fx_Battle_Thrust_A_Blue.png",
    "width": 330,
    "height": 220,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Thrust_A_Dark.png": {
    "file": "Fx_Battle_Thrust_A_Dark.png",
    "width": 330,
    "height": 220,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Thrust_A_Normal.png": {
    "file": "Fx_Battle_Thrust_A_Normal.png",
    "width": 330,
    "height": 220,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Battle_Wave_Box.png": {
    "file": "Fx_Battle_Wave_Box.png",
    "width": 38,
    "height": 38,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Battle_Wave_Line.png": {
    "file": "Fx_Battle_Wave_Line.png",
    "width": 191,
    "height": 19,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Battle_Wave_Wall.png": {
    "file": "Fx_Battle_Wave_Wall.png",
    "width": 256,
    "height": 256,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Birdramon_Attack_Projectile.png": {
    "file": "Fx_Birdramon_Attack_Projectile.png",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Birdramon_Attack_Projectile_Hit.png": {
    "file": "Fx_Birdramon_Attack_Projectile_Hit.png",
    "width": 520,
    "height": 390,
    "cols": 4,
    "rows": 3,
    "frames": 10
  },
  "Fx_Biyomon_Attack_Projectile.png": {
    "file": "Fx_Biyomon_Attack_Projectile.png",
    "width": 180,
    "height": 60,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Biyomon_Attack_Projectile_Hit.png": {
    "file": "Fx_Biyomon_Attack_Projectile_Hit.png",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_BlueMeramon_Attack_Projectile.png": {
    "file": "Fx_BlueMeramon_Attack_Projectile.png",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_BlueMeramon_Attack_Projectile_Hit.png": {
    "file": "Fx_BlueMeramon_Attack_Projectile_Hit.png",
    "width": 450,
    "height": 300,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_BryweLudramon_Attack_Projectile.png": {
    "file": "Fx_BryweLudramon_Attack_Projectile.png",
    "width": 360,
    "height": 120,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_BryweLudramon_Attack_Projectile_Hit.png": {
    "file": "Fx_BryweLudramon_Attack_Projectile_Hit.png",
    "width": 630,
    "height": 420,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Budmon_Attack_Projectile.png": {
    "file": "Fx_Budmon_Attack_Projectile.png",
    "width": 24,
    "height": 24,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Budmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Budmon_Attack_Projectile_Hit.png",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Bukamon_Attack_Hit.png": {
    "file": "Fx_Bukamon_Attack_Hit.png",
    "width": 150,
    "height": 210,
    "cols": 2,
    "rows": 3,
    "frames": 5
  },
  "Fx_Bukamon_Attack_Projectile.png": {
    "file": "Fx_Bukamon_Attack_Projectile.png",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Candlemon_Attack_Hit.png": {
    "file": "Fx_Candlemon_Attack_Hit.png",
    "width": 180,
    "height": 120,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Candlemon_Projectile.png": {
    "file": "Fx_Candlemon_Projectile.png",
    "width": 210,
    "height": 70,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Cherrymon_Attack_Projectile.png": {
    "file": "Fx_Cherrymon_Attack_Projectile.png",
    "width": 140,
    "height": 140,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Chibomon_Attack_Projectile.png": {
    "file": "Fx_Chibomon_Attack_Projectile.png",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Chibomon_Attack_Projectile_Hit.png": {
    "file": "Fx_Chibomon_Attack_Projectile_Hit.png",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Choromon_Attack_Projectile.png": {
    "file": "Fx_Choromon_Attack_Projectile.png",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Choromon_Attack_Projectile_Hit.png": {
    "file": "Fx_Choromon_Attack_Projectile_Hit.png",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Common_Buff_Attack_Fast.png": {
    "file": "Fx_Common_Buff_Attack_Fast.png",
    "width": 480,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Common_Buff_Attack_Slow_0.png": {
    "file": "Fx_Common_Buff_Attack_Slow_0.png",
    "width": 111,
    "height": 50,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Attack_Slow_1.png": {
    "file": "Fx_Common_Buff_Attack_Slow_1.png",
    "width": 90,
    "height": 90,
    "cols": 1,
    "rows": 2,
    "frames": 2
  },
  "Fx_Common_Buff_Skill_Cool_Fast_0.png": {
    "file": "Fx_Common_Buff_Skill_Cool_Fast_0.png",
    "width": 96,
    "height": 120,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Common_Buff_Skill_Cool_Fast_1.png": {
    "file": "Fx_Common_Buff_Skill_Cool_Fast_1.png",
    "width": 64,
    "height": 64,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Skill_Cool_Fast_2.png": {
    "file": "Fx_Common_Buff_Skill_Cool_Fast_2.png",
    "width": 64,
    "height": 64,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Skill_Cool_Fast_3.png": {
    "file": "Fx_Common_Buff_Skill_Cool_Fast_3.png",
    "width": 109,
    "height": 131,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Skill_Cool_Slow_1.png": {
    "file": "Fx_Common_Buff_Skill_Cool_Slow_1.png",
    "width": 64,
    "height": 64,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Skill_Cool_Slow_2.png": {
    "file": "Fx_Common_Buff_Skill_Cool_Slow_2.png",
    "width": 64,
    "height": 64,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Skill_Cool_Slow_3.png": {
    "file": "Fx_Common_Buff_Skill_Cool_Slow_3.png",
    "width": 109,
    "height": 131,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Buff_Skill_Cool_Slow_5.png": {
    "file": "Fx_Common_Buff_Skill_Cool_Slow_5.png",
    "width": 120,
    "height": 40,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Common_Curtain.png": {
    "file": "Fx_Common_Curtain.png",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Damage_Cut_2.png": {
    "file": "Fx_Common_Damage_Cut_2.png",
    "width": 95,
    "height": 87,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_DotDamage_Fire.png": {
    "file": "Fx_Common_DotDamage_Fire.png",
    "width": 240,
    "height": 220,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Common_DotDamage_Fire_Fog.png": {
    "file": "Fx_Common_DotDamage_Fire_Fog.png",
    "width": 100,
    "height": 100,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_DotDamage_Freeze.png": {
    "file": "Fx_Common_DotDamage_Freeze.png",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Common_DotDamage_Freeze_Fog.png": {
    "file": "Fx_Common_DotDamage_Freeze_Fog.png",
    "width": 86,
    "height": 93,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_DotDamage_Normal.png": {
    "file": "Fx_Common_DotDamage_Normal.png",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Common_FxLine.png": {
    "file": "Fx_Common_FxLine.png",
    "width": 64,
    "height": 64,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_0.png": {
    "file": "Fx_Common_Heal_0.png",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_1.png": {
    "file": "Fx_Common_Heal_1.png",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_2.png": {
    "file": "Fx_Common_Heal_2.png",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_3.png": {
    "file": "Fx_Common_Heal_3.png",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_Loop_0.png": {
    "file": "Fx_Common_Heal_Loop_0.png",
    "width": 160,
    "height": 160,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_Loop_1.png": {
    "file": "Fx_Common_Heal_Loop_1.png",
    "width": 160,
    "height": 160,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_Loop_2.png": {
    "file": "Fx_Common_Heal_Loop_2.png",
    "width": 26,
    "height": 25,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_Loop_3.png": {
    "file": "Fx_Common_Heal_Loop_3.png",
    "width": 25,
    "height": 25,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Heal_Loop_4.png": {
    "file": "Fx_Common_Heal_Loop_4.png",
    "width": 64,
    "height": 64,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Common_Invincible.png": {
    "file": "Fx_Common_Invincible.png",
    "width": 135,
    "height": 135,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Common_Shield.png": {
    "file": "Fx_Common_Shield.png",
    "width": 90,
    "height": 90,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Common_Stun.png": {
    "file": "Fx_Common_Stun.png",
    "width": 85,
    "height": 150,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Cupimon_Attack_Projectile.png": {
    "file": "Fx_Cupimon_Attack_Projectile.png",
    "width": 50,
    "height": 50,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Cupimon_Attack_Projectile_Hit.png": {
    "file": "Fx_Cupimon_Attack_Projectile_Hit.png",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Damage_Cut_0.png": {
    "file": "Fx_Damage_Cut_0.png",
    "width": 100,
    "height": 100,
    "cols": 1,
    "rows": 2,
    "frames": 2
  },
  "Fx_Damage_Cut_1.png": {
    "file": "Fx_Damage_Cut_1.png",
    "width": 100,
    "height": 100,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Data.png": {
    "file": "Fx_Data.png",
    "width": 54,
    "height": 54,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Datamon_Attack_Projectile.png": {
    "file": "Fx_Datamon_Attack_Projectile.png",
    "width": 128,
    "height": 128,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_DemiMeramon_Attack_Projectile.png": {
    "file": "Fx_DemiMeramon_Attack_Projectile.png",
    "width": 60,
    "height": 30,
    "cols": 2,
    "rows": 1,
    "frames": 2
  },
  "Fx_Diablomon_Attack_Projectile.png": {
    "file": "Fx_Diablomon_Attack_Projectile.png",
    "width": 210,
    "height": 70,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Diablomon_Attack_Projectile_2.png": {
    "file": "Fx_Diablomon_Attack_Projectile_2.png",
    "width": 70,
    "height": 70,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Digitamamon_Attack_Projectile_A.png": {
    "file": "Fx_Digitamamon_Attack_Projectile_A.png",
    "width": 130,
    "height": 130,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Digitamamon_Attack_Projectile_B.png": {
    "file": "Fx_Digitamamon_Attack_Projectile_B.png",
    "width": 150,
    "height": 150,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Digitamamon_Attack_Projectile_Hit.png": {
    "file": "Fx_Digitamamon_Attack_Projectile_Hit.png",
    "width": 240,
    "height": 240,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Digmon_attack_Projceile.png": {
    "file": "Fx_Digmon_attack_Projceile.png",
    "width": 150,
    "height": 50,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Digmon_attack_Projceile_Hit.png": {
    "file": "Fx_Digmon_attack_Projceile_Hit.png",
    "width": 160,
    "height": 160,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Dinobeemon_Attack_Hit.png": {
    "file": "Fx_Dinobeemon_Attack_Hit.png",
    "width": 390,
    "height": 260,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Divermon_Attack_Projectile.png": {
    "file": "Fx_Divermon_Attack_Projectile.png",
    "width": 200,
    "height": 200,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Dokugumon_Attack_Hit.png": {
    "file": "Fx_Dokugumon_Attack_Hit.png",
    "width": 83,
    "height": 86,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Dracmon_Attack_Projectile.png": {
    "file": "Fx_Dracmon_Attack_Projectile.png",
    "width": 210,
    "height": 70,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Dracmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Dracmon_Attack_Projectile_Hit.png",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Duramon_Attack_Hit.png": {
    "file": "Fx_Duramon_Attack_Hit.png",
    "width": 540,
    "height": 360,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Durandamon_Attack_Hit.png": {
    "file": "Fx_Durandamon_Attack_Hit.png",
    "width": 390,
    "height": 260,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Espimon_Attack_Projectile.png": {
    "file": "Fx_Espimon_Attack_Projectile.png",
    "width": 160,
    "height": 160,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Espimon_Attack_Projectile_Hit.png": {
    "file": "Fx_Espimon_Attack_Projectile_Hit.png",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Etemon_Attack_Projectile.png": {
    "file": "Fx_Etemon_Attack_Projectile.png",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Flamedramon_attack_Projceile.png": {
    "file": "Fx_Flamedramon_attack_Projceile.png",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Flamedramon_attack_Projceile_Hit.png": {
    "file": "Fx_Flamedramon_attack_Projceile_Hit.png",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Flarelizamon_Attack_Hit.png": {
    "file": "Fx_Flarelizamon_Attack_Hit.png",
    "width": 250,
    "height": 300,
    "cols": 5,
    "rows": 1,
    "frames": 5
  },
  "Fx_Flymon_Attack_Projectile.png": {
    "file": "Fx_Flymon_Attack_Projectile.png",
    "width": 180,
    "height": 60,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Frigimon_Attack_Hit.png": {
    "file": "Fx_Frigimon_Attack_Hit.png",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Fumamon_Attack_Hit.png": {
    "file": "Fx_Fumamon_Attack_Hit.png",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Gabumon_Attack_Hit.png": {
    "file": "Fx_Gabumon_Attack_Hit.png",
    "width": 570,
    "height": 570,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Gallantmon_Attack_Projectile_1.png": {
    "file": "Fx_Gallantmon_Attack_Projectile_1.png",
    "width": 140,
    "height": 140,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Gallantmon_Attack_Projectile_2.png": {
    "file": "Fx_Gallantmon_Attack_Projectile_2.png",
    "width": 140,
    "height": 140,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Gallantmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Gallantmon_Attack_Projectile_Hit.png",
    "width": 540,
    "height": 360,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Gargomon_Attack_Hit.png": {
    "file": "Fx_Gargomon_Attack_Hit.png",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Garudamon_Attack_Projectile.png": {
    "file": "Fx_Garudamon_Attack_Projectile.png",
    "width": 320,
    "height": 320,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Garudamon_Attack_Projectile_Hit.png": {
    "file": "Fx_Garudamon_Attack_Projectile_Hit.png",
    "width": 600,
    "height": 600,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Garurumon_Attack_Hit.png": {
    "file": "Fx_Garurumon_Attack_Hit.png",
    "width": 420,
    "height": 420,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Gatomon_Attack_Hit.png": {
    "file": "Fx_Gatomon_Attack_Hit.png",
    "width": 110,
    "height": 110,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Gekomon_Attack_Hit.png": {
    "file": "Fx_Gekomon_Attack_Hit.png",
    "width": 304,
    "height": 152,
    "cols": 4,
    "rows": 2,
    "frames": 7
  },
  "Fx_Gekomon_Attack_Projectile.png": {
    "file": "Fx_Gekomon_Attack_Projectile.png",
    "width": 72,
    "height": 68,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Gesomon_Projectile.png": {
    "file": "Fx_Gesomon_Projectile.png",
    "width": 128,
    "height": 128,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Gesomon_Projectile_Hit.png": {
    "file": "Fx_Gesomon_Projectile_Hit.png",
    "width": 180,
    "height": 270,
    "cols": 2,
    "rows": 3,
    "frames": 6
  },
  "Fx_Ghostmon_Attack_Hit.png": {
    "file": "Fx_Ghostmon_Attack_Hit.png",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Ghostmon_Projectile.png": {
    "file": "Fx_Ghostmon_Projectile.png",
    "width": 50,
    "height": 150,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Gigadramon_Projectile.png": {
    "file": "Fx_Gigadramon_Projectile.png",
    "width": 60,
    "height": 90,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Gomamon_Attack_Hit_A.png": {
    "file": "Fx_Gomamon_Attack_Hit_A.png",
    "width": 192,
    "height": 128,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Gomamon_Attack_Hit_B.png": {
    "file": "Fx_Gomamon_Attack_Hit_B.png",
    "width": 192,
    "height": 128,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Gomamon_Attack_Projectile.png": {
    "file": "Fx_Gomamon_Attack_Projectile.png",
    "width": 192,
    "height": 256,
    "cols": 3,
    "rows": 4,
    "frames": 12
  },
  "Fx_Gomamon_Attack_Projectile_Fish_A.png": {
    "file": "Fx_Gomamon_Attack_Projectile_Fish_A.png",
    "width": 32,
    "height": 32,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Gomamon_Attack_Projectile_Fish_B.png": {
    "file": "Fx_Gomamon_Attack_Projectile_Fish_B.png",
    "width": 32,
    "height": 32,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Gomamon_Attack_Projectile_Fish_C.png": {
    "file": "Fx_Gomamon_Attack_Projectile_Fish_C.png",
    "width": 32,
    "height": 32,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Gomamon_Attack_Projectile_Fish_D.png": {
    "file": "Fx_Gomamon_Attack_Projectile_Fish_D.png",
    "width": 32,
    "height": 32,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Greymon_Attack_Projectile_Hit.png": {
    "file": "Fx_Greymon_Attack_Projectile_Hit.png",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Growlmon_Attack_Projectile.png": {
    "file": "Fx_Growlmon_Attack_Projectile.png",
    "width": 210,
    "height": 70,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Growlmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Growlmon_Attack_Projectile_Hit.png",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Guardromon_Attack_Projectile_Hit.png": {
    "file": "Fx_Guardromon_Attack_Projectile_Hit.png",
    "width": 240,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Guardromon_Projectile.png": {
    "file": "Fx_Guardromon_Projectile.png",
    "width": 60,
    "height": 90,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Guilmon_Attack_Projectile.png": {
    "file": "Fx_Guilmon_Attack_Projectile.png",
    "width": 120,
    "height": 40,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Guilmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Guilmon_Attack_Projectile_Hit.png",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Guradromon_Gold_Projectile.png": {
    "file": "Fx_Guradromon_Gold_Projectile.png",
    "width": 60,
    "height": 90,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Hagurumon_Attack_Projectile.png": {
    "file": "Fx_Hagurumon_Attack_Projectile.png",
    "width": 256,
    "height": 128,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Halsemonon_Attack_Projectile.png": {
    "file": "Fx_Halsemonon_Attack_Projectile.png",
    "width": 360,
    "height": 120,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Hawkmon_Attack_Projectile.png": {
    "file": "Fx_Hawkmon_Attack_Projectile.png",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Hawkmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Hawkmon_Attack_Projectile_Hit.png",
    "width": 330,
    "height": 330,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_HeavyLeomon_Attack_Hit.png": {
    "file": "Fx_HeavyLeomon_Attack_Hit.png",
    "width": 600,
    "height": 400,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_HerculesKabuterimon_Attack_Hit.png": {
    "file": "Fx_HerculesKabuterimon_Attack_Hit.png",
    "width": 660,
    "height": 440,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Hi-Commandramon_Attack_Projectile.png": {
    "file": "Fx_Hi-Commandramon_Attack_Projectile.png",
    "width": 180,
    "height": 180,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Hi-Commandramon_Attack_Projectile_Hit.png": {
    "file": "Fx_Hi-Commandramon_Attack_Projectile_Hit.png",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_HiAndromon_Attack_Projectile.png": {
    "file": "Fx_HiAndromon_Attack_Projectile.png",
    "width": 300,
    "height": 300,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_HiAndromon_Attack_Projectile_Hit.png": {
    "file": "Fx_HiAndromon_Attack_Projectile_Hit.png",
    "width": 300,
    "height": 300,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_HippoGryphonmon_Attack_Projectile.png": {
    "file": "Fx_HippoGryphonmon_Attack_Projectile.png",
    "width": 440,
    "height": 440,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_HippoGryphonmon_Attack_Projectile_Hit.png": {
    "file": "Fx_HippoGryphonmon_Attack_Projectile_Hit.png",
    "width": 560,
    "height": 560,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_HoverEspimon_Attack_Projectile.png": {
    "file": "Fx_HoverEspimon_Attack_Projectile.png",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_HoverEspimon_Attack_Projectile_Hit.png": {
    "file": "Fx_HoverEspimon_Attack_Projectile_Hit.png",
    "width": 390,
    "height": 260,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Hudiemon_Attack_Projectile.png": {
    "file": "Fx_Hudiemon_Attack_Projectile.png",
    "width": 240,
    "height": 80,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Hydramon_Attack_Projectile.png": {
    "file": "Fx_Hydramon_Attack_Projectile.png",
    "width": 480,
    "height": 160,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Hydramon_Attack_Projectile_Hit.png": {
    "file": "Fx_Hydramon_Attack_Projectile_Hit.png",
    "width": 270,
    "height": 270,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Fx_Icemon_Attack_Projectile.png": {
    "file": "Fx_Icemon_Attack_Projectile.png",
    "width": 120,
    "height": 120,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Icemon_Attack_Projectile_Hit.png": {
    "file": "Fx_Icemon_Attack_Projectile_Hit.png",
    "width": 420,
    "height": 140,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Ikkakumon_Attack_Hit.png": {
    "file": "Fx_Ikkakumon_Attack_Hit.png",
    "width": 384,
    "height": 256,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Ikkakumon_Attack_Projectile.png": {
    "file": "Fx_Ikkakumon_Attack_Projectile.png",
    "width": 100,
    "height": 300,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Imperialdramon_DragonMode_Attack_Projectile.png": {
    "file": "Fx_Imperialdramon_DragonMode_Attack_Projectile.png",
    "width": 47,
    "height": 49,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Imperialdramon_DragonMode_Attack_Projectile_Hit.png": {
    "file": "Fx_Imperialdramon_DragonMode_Attack_Projectile_Hit.png",
    "width": 900,
    "height": 900,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Imperialdramon_FighterMode_Attack_Hit.png": {
    "file": "Fx_Imperialdramon_FighterMode_Attack_Hit.png",
    "width": 690,
    "height": 460,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Itembox_Ling_B.png": {
    "file": "Fx_Itembox_Ling_B.png",
    "width": 74,
    "height": 74,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Jagamon_Attack_Projectile.png": {
    "file": "Fx_Jagamon_Attack_Projectile.png",
    "width": 200,
    "height": 100,
    "cols": 2,
    "rows": 1,
    "frames": 2
  },
  "Fx_Jagamon_Attack_Projectile_Hit.png": {
    "file": "Fx_Jagamon_Attack_Projectile_Hit.png",
    "width": 280,
    "height": 280,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Jazardmon_Attack_Projectile.png": {
    "file": "Fx_Jazardmon_Attack_Projectile.png",
    "width": 360,
    "height": 120,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Jazardmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Jazardmon_Attack_Projectile_Hit.png",
    "width": 330,
    "height": 220,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Jazarichmon_Attack_Projectile.png": {
    "file": "Fx_Jazarichmon_Attack_Projectile.png",
    "width": 260,
    "height": 260,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Jazarichmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Jazarichmon_Attack_Projectile_Hit.png",
    "width": 320,
    "height": 320,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Kabuterimon_Projectile_Attack.png": {
    "file": "Fx_Kabuterimon_Projectile_Attack.png",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Kabuterimon_Projectile_Attack_Hit.png": {
    "file": "Fx_Kabuterimon_Projectile_Attack_Hit.png",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Keramon_Attack_Projectile.png": {
    "file": "Fx_Keramon_Attack_Projectile.png",
    "width": 120,
    "height": 40,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Kiwimon_Attack_Hit.png": {
    "file": "Fx_Kiwimon_Attack_Hit.png",
    "width": 528,
    "height": 260,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Kiwimon_Attack_Projectile.png": {
    "file": "Fx_Kiwimon_Attack_Projectile.png",
    "width": 122,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Kokatorimon_Attack_Projectile.png": {
    "file": "Fx_Kokatorimon_Attack_Projectile.png",
    "width": 100,
    "height": 50,
    "cols": 2,
    "rows": 1,
    "frames": 2
  },
  "Fx_Kokatorimon_Attack_Projectile_Hit.png": {
    "file": "Fx_Kokatorimon_Attack_Projectile_Hit.png",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Koromon_Attack_Projectile.png": {
    "file": "Fx_Koromon_Attack_Projectile.png",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Koromon_Attack_Projectile_Hit.png": {
    "file": "Fx_Koromon_Attack_Projectile_Hit.png",
    "width": 150,
    "height": 210,
    "cols": 2,
    "rows": 3,
    "frames": 5
  },
  "Fx_Kyubimon_Attack_Projectile.png": {
    "file": "Fx_Kyubimon_Attack_Projectile.png",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Kyubimon_Attack_Projectile_Hit_A.png": {
    "file": "Fx_Kyubimon_Attack_Projectile_Hit_A.png",
    "width": 270,
    "height": 270,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Fx_Kyubimon_Attack_Projectile_Hit_B.png": {
    "file": "Fx_Kyubimon_Attack_Projectile_Hit_B.png",
    "width": 180,
    "height": 120,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Kyukimon_Attack_Hit.png": {
    "file": "Fx_Kyukimon_Attack_Hit.png",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_LadyDevimon_Attack_Hit.png": {
    "file": "Fx_LadyDevimon_Attack_Hit.png",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_LadyDevimon_Projectile.png": {
    "file": "Fx_LadyDevimon_Projectile.png",
    "width": 200,
    "height": 200,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Lalamon_Attack_Projectile.png": {
    "file": "Fx_Lalamon_Attack_Projectile.png",
    "width": 90,
    "height": 30,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Lalamon_Attack_Projectile_Hit.png": {
    "file": "Fx_Lalamon_Attack_Projectile_Hit.png",
    "width": 180,
    "height": 120,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Lavogaritamon_Attack_Projectile.png": {
    "file": "Fx_Lavogaritamon_Attack_Projectile.png",
    "width": 660,
    "height": 660,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Lavogaritamon_Attack_Projectile_Hit.png": {
    "file": "Fx_Lavogaritamon_Attack_Projectile_Hit.png",
    "width": 600,
    "height": 400,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Leomon_Attack_Projectile.png": {
    "file": "Fx_Leomon_Attack_Projectile.png",
    "width": 90,
    "height": 240,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Lilamon_Attack_Projectile.png": {
    "file": "Fx_Lilamon_Attack_Projectile.png",
    "width": 780,
    "height": 260,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Lilamon_Attack_Projectile_Hit.png": {
    "file": "Fx_Lilamon_Attack_Projectile_Hit.png",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Lillymon_Attack_Projectile.png": {
    "file": "Fx_Lillymon_Attack_Projectile.png",
    "width": 480,
    "height": 160,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Lillymon_Attack_Projectile_Hit.png": {
    "file": "Fx_Lillymon_Attack_Projectile_Hit.png",
    "width": 450,
    "height": 450,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Machinedramon_Attack_Projectile.png": {
    "file": "Fx_Machinedramon_Attack_Projectile.png",
    "width": 780,
    "height": 520,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Machinedramon_Attack_Projectile_Hit.png": {
    "file": "Fx_Machinedramon_Attack_Projectile_Hit.png",
    "width": 600,
    "height": 400,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Machmon_Attack_Projectile.png": {
    "file": "Fx_Machmon_Attack_Projectile.png",
    "width": 60,
    "height": 60,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Madleomon_Attack_Projectile.png": {
    "file": "Fx_Madleomon_Attack_Projectile.png",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Madleomon_Attack_Projectile_Hit.png": {
    "file": "Fx_Madleomon_Attack_Projectile_Hit.png",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_MagnaAngemon_Attack_Hit.png": {
    "file": "Fx_MagnaAngemon_Attack_Hit.png",
    "width": 750,
    "height": 750,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Magnadramon_Attack_Projectile.png": {
    "file": "Fx_Magnadramon_Attack_Projectile.png",
    "width": 480,
    "height": 240,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Magnadramon_Attack_Projectile_Hit.png": {
    "file": "Fx_Magnadramon_Attack_Projectile_Hit.png",
    "width": 600,
    "height": 600,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Mammothmon_Attack_Hit.png": {
    "file": "Fx_Mammothmon_Attack_Hit.png",
    "width": 510,
    "height": 510,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_MarineBullmon_Attack_Projectile.png": {
    "file": "Fx_MarineBullmon_Attack_Projectile.png",
    "width": 81,
    "height": 108,
    "cols": 1,
    "rows": 2,
    "frames": 2
  },
  "Fx_MarineBullmon_Attack_Projectile_Hit.png": {
    "file": "Fx_MarineBullmon_Attack_Projectile_Hit.png",
    "width": 375,
    "height": 232,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_MegaGargomon_Attack_Projectile_A.png": {
    "file": "Fx_MegaGargomon_Attack_Projectile_A.png",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_MegaGargomon_Attack_Projectile_B.png": {
    "file": "Fx_MegaGargomon_Attack_Projectile_B.png",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_MegaGargomon_Attack_Projectile_Hit_A.png": {
    "file": "Fx_MegaGargomon_Attack_Projectile_Hit_A.png",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_MegaGargomon_Attack_Projectile_Hit_B.png": {
    "file": "Fx_MegaGargomon_Attack_Projectile_Hit_B.png",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_MegaKabuterimon_Attack_Projectile.png": {
    "file": "Fx_MegaKabuterimon_Attack_Projectile.png",
    "width": 420,
    "height": 140,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_MegaKabuterimon_Attack_Projectile_Hit.png": {
    "file": "Fx_MegaKabuterimon_Attack_Projectile_Hit.png",
    "width": 450,
    "height": 300,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_MegaSeadramon_Attack_Projectile.png": {
    "file": "Fx_MegaSeadramon_Attack_Projectile.png",
    "width": 450,
    "height": 150,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_MegaSeadramon_Attack_Projectile_Hit_A.png": {
    "file": "Fx_MegaSeadramon_Attack_Projectile_Hit_A.png",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_MegaSeadramon_Attack_Projectile_Hit_B.png": {
    "file": "Fx_MegaSeadramon_Attack_Projectile_Hit_B.png",
    "width": 450,
    "height": 300,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Mekanorimon_Attack_Projectile.png": {
    "file": "Fx_Mekanorimon_Attack_Projectile.png",
    "width": 300,
    "height": 100,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Mekanorimon_Attack_Projectile_Hit.png": {
    "file": "Fx_Mekanorimon_Attack_Projectile_Hit.png",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Member_AT_Hit_Dark_0.png": {
    "file": "Fx_Member_AT_Hit_Dark_0.png",
    "width": 172,
    "height": 168,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Hit_Fire_0.png": {
    "file": "Fx_Member_AT_Hit_Fire_0.png",
    "width": 166,
    "height": 166,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Hit_Lightning_0.png": {
    "file": "Fx_Member_AT_Hit_Lightning_0.png",
    "width": 244,
    "height": 256,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Hit_Lightning_1.png": {
    "file": "Fx_Member_AT_Hit_Lightning_1.png",
    "width": 244,
    "height": 256,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Hit_Normal.png": {
    "file": "Fx_Member_AT_Hit_Normal.png",
    "width": 327,
    "height": 242,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Member_AT_Hit_Poison.png": {
    "file": "Fx_Member_AT_Hit_Poison.png",
    "width": 261,
    "height": 186,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Member_AT_Hit_Slash_0.png": {
    "file": "Fx_Member_AT_Hit_Slash_0.png",
    "width": 411,
    "height": 268,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Member_AT_Hit_Water.png": {
    "file": "Fx_Member_AT_Hit_Water.png",
    "width": 303,
    "height": 202,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Member_AT_Trail_Fire_0.png": {
    "file": "Fx_Member_AT_Trail_Fire_0.png",
    "width": 160,
    "height": 216,
    "cols": 1,
    "rows": 2,
    "frames": 2
  },
  "Fx_Member_AT_Trail_Paritcle.png": {
    "file": "Fx_Member_AT_Trail_Paritcle.png",
    "width": 16,
    "height": 16,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Member_AT_Trail_Paritcle_Dark.png": {
    "file": "Fx_Member_AT_Trail_Paritcle_Dark.png",
    "width": 128,
    "height": 128,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Trail_Paritcle_Fire.png": {
    "file": "Fx_Member_AT_Trail_Paritcle_Fire.png",
    "width": 64,
    "height": 64,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Trail_Paritcle_Leaf.png": {
    "file": "Fx_Member_AT_Trail_Paritcle_Leaf.png",
    "width": 128,
    "height": 128,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Trail_Paritcle_Light.png": {
    "file": "Fx_Member_AT_Trail_Paritcle_Light.png",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Member_AT_Trail_Paritcle_Light_0.png": {
    "file": "Fx_Member_AT_Trail_Paritcle_Light_0.png",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Member_AT_Trail_Paritcle_Lightning.png": {
    "file": "Fx_Member_AT_Trail_Paritcle_Lightning.png",
    "width": 256,
    "height": 256,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Member_AT_Trail_Paritcle_Water.png": {
    "file": "Fx_Member_AT_Trail_Paritcle_Water.png",
    "width": 120,
    "height": 120,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Meramon_Attack_Hit.png": {
    "file": "Fx_Meramon_Attack_Hit.png",
    "width": 360,
    "height": 360,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Fx_MetalGarurumon_Attack_Hit.png": {
    "file": "Fx_MetalGarurumon_Attack_Hit.png",
    "width": 840,
    "height": 840,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_MetalGreymon_Attack_Projectile.png": {
    "file": "Fx_MetalGreymon_Attack_Projectile.png",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_MetalGreymon_Attack_Projectile_Hit.png": {
    "file": "Fx_MetalGreymon_Attack_Projectile_Hit.png",
    "width": 840,
    "height": 840,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_MetalSeadramon_Attack_Hit.png": {
    "file": "Fx_MetalSeadramon_Attack_Hit.png",
    "width": 690,
    "height": 460,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Meteormon_Attack_Projectile.png": {
    "file": "Fx_Meteormon_Attack_Projectile.png",
    "width": 460,
    "height": 460,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Meteormon_Attack_Projectile_Hit.png": {
    "file": "Fx_Meteormon_Attack_Projectile_Hit.png",
    "width": 480,
    "height": 480,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Minomon_Attack_Projectile.png": {
    "file": "Fx_Minomon_Attack_Projectile.png",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Missimon_Attack_Hit.png": {
    "file": "Fx_Missimon_Attack_Hit.png",
    "width": 160,
    "height": 160,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Mojyamon_Attack_Projectile.png": {
    "file": "Fx_Mojyamon_Attack_Projectile.png",
    "width": 110,
    "height": 330,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Monzaemon_Attack_Projectile.png": {
    "file": "Fx_Monzaemon_Attack_Projectile.png",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Monzaemon_Attack_Projectile_Hit.png": {
    "file": "Fx_Monzaemon_Attack_Projectile_Hit.png",
    "width": 390,
    "height": 130,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Mushroomon_Attack_Projectile.png": {
    "file": "Fx_Mushroomon_Attack_Projectile.png",
    "width": 30,
    "height": 30,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Myotismon_Attack_Projectile.png": {
    "file": "Fx_Myotismon_Attack_Projectile.png",
    "width": 200,
    "height": 200,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Myotismon_Attack_Projectile_Hit.png": {
    "file": "Fx_Myotismon_Attack_Projectile_Hit.png",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Nefertimon_attack_Projceile.png": {
    "file": "Fx_Nefertimon_attack_Projceile.png",
    "width": 40,
    "height": 40,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Numemon_Attack_Hit.png": {
    "file": "Fx_Numemon_Attack_Hit.png",
    "width": 276,
    "height": 166,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Numemon_Projectile.png": {
    "file": "Fx_Numemon_Projectile.png",
    "width": 40,
    "height": 40,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Nyokimon_Attack_Projectile.png": {
    "file": "Fx_Nyokimon_Attack_Projectile.png",
    "width": 180,
    "height": 60,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Nyokimon_Attack_Projectile_Hit.png": {
    "file": "Fx_Nyokimon_Attack_Projectile_Hit.png",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Oboromon_Attack_Hit.png": {
    "file": "Fx_Oboromon_Attack_Hit.png",
    "width": 540,
    "height": 360,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Octomon_Projectile.png": {
    "file": "Fx_Octomon_Projectile.png",
    "width": 150,
    "height": 50,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Otamamon_Attack_Hit.png": {
    "file": "Fx_Otamamon_Attack_Hit.png",
    "width": 428,
    "height": 214,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Otamamon_Attack_Projectile.png": {
    "file": "Fx_Otamamon_Attack_Projectile.png",
    "width": 90,
    "height": 78,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Pagumon_Attack_Projectile.png": {
    "file": "Fx_Pagumon_Attack_Projectile.png",
    "width": 90,
    "height": 78,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Pagumon_Attack_Projectile_Hit.png": {
    "file": "Fx_Pagumon_Attack_Projectile_Hit.png",
    "width": 428,
    "height": 214,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Paildramon_Attack_Hit.png": {
    "file": "Fx_Paildramon_Attack_Hit.png",
    "width": 690,
    "height": 460,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Palmon_Attack_Hit_A.png": {
    "file": "Fx_Palmon_Attack_Hit_A.png",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Palmon_Attack_Hit_B.png": {
    "file": "Fx_Palmon_Attack_Hit_B.png",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Parrotmon_Attack_Hit.png": {
    "file": "Fx_Parrotmon_Attack_Hit.png",
    "width": 780,
    "height": 520,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Patamon_Attack_Projcetile.png": {
    "file": "Fx_Patamon_Attack_Projcetile.png",
    "width": 240,
    "height": 160,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Patamon_Attack_Projcetile_Hit.png": {
    "file": "Fx_Patamon_Attack_Projcetile_Hit.png",
    "width": 240,
    "height": 160,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Pegasusmon_attack_Projceile.png": {
    "file": "Fx_Pegasusmon_attack_Projceile.png",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Pegasusmon_attack_Projceile_Hit.png": {
    "file": "Fx_Pegasusmon_attack_Projceile_Hit.png",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Petermon_Attack_Projectile.png": {
    "file": "Fx_Petermon_Attack_Projectile.png",
    "width": 140,
    "height": 140,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Petermon_Attack_Projectile_Hit.png": {
    "file": "Fx_Petermon_Attack_Projectile_Hit.png",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 4
  },
  "Fx_Phoenixmon_Attack_Projectile.png": {
    "file": "Fx_Phoenixmon_Attack_Projectile.png",
    "width": 240,
    "height": 240,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Phoenixmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Phoenixmon_Attack_Projectile_Hit.png",
    "width": 880,
    "height": 660,
    "cols": 4,
    "rows": 3,
    "frames": 12
  },
  "Fx_Phoenixmon_Attack_Projectile_Hit_2.png": {
    "file": "Fx_Phoenixmon_Attack_Projectile_Hit_2.png",
    "width": 240,
    "height": 240,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Picodevilmon_Attack_Projectile.png": {
    "file": "Fx_Picodevilmon_Attack_Projectile.png",
    "width": 60,
    "height": 60,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Picodevilmon_Attack_Projectile_2.png": {
    "file": "Fx_Picodevilmon_Attack_Projectile_2.png",
    "width": 70,
    "height": 70,
    "cols": 1,
    "rows": 2,
    "frames": 2
  },
  "Fx_Piedmon_Attack_Projectile.png": {
    "file": "Fx_Piedmon_Attack_Projectile.png",
    "width": 540,
    "height": 180,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Piedmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Piedmon_Attack_Projectile_Hit.png",
    "width": 690,
    "height": 690,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Pinamon_Attack_Projectile.png": {
    "file": "Fx_Pinamon_Attack_Projectile.png",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Pinamon_Attack_Projectile_Hit.png": {
    "file": "Fx_Pinamon_Attack_Projectile_Hit.png",
    "width": 180,
    "height": 120,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Piximon_Projectile.png": {
    "file": "Fx_Piximon_Projectile.png",
    "width": 128,
    "height": 128,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_PolarBearmon_Attack_Projectile.png": {
    "file": "Fx_PolarBearmon_Attack_Projectile.png",
    "width": 270,
    "height": 90,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_PolarBearmon_Attack_Projectile_Hit.png": {
    "file": "Fx_PolarBearmon_Attack_Projectile_Hit.png",
    "width": 300,
    "height": 300,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Porcupamon_Attack_Projectile.png": {
    "file": "Fx_Porcupamon_Attack_Projectile.png",
    "width": 90,
    "height": 90,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_Poromon_Attack_Projectile.png": {
    "file": "Fx_Poromon_Attack_Projectile.png",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Poromon_Attack_Projectile_Hit.png": {
    "file": "Fx_Poromon_Attack_Projectile_Hit.png",
    "width": 160,
    "height": 160,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Pumpkinmon_Attack_Projectile.png": {
    "file": "Fx_Pumpkinmon_Attack_Projectile.png",
    "width": 61,
    "height": 53,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Puttimon_Attack_Projectile.png": {
    "file": "Fx_Puttimon_Attack_Projectile.png",
    "width": 90,
    "height": 30,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Puttimon_Attack_Projectile_Hit.png": {
    "file": "Fx_Puttimon_Attack_Projectile_Hit.png",
    "width": 80,
    "height": 80,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_RaijiLudomon_Attack_Projectile.png": {
    "file": "Fx_RaijiLudomon_Attack_Projectile.png",
    "width": 300,
    "height": 100,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_RaijiLudomon_Attack_Projectile_Hit.png": {
    "file": "Fx_RaijiLudomon_Attack_Projectile_Hit.png",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Rapidmon_Attack_Projectile.png": {
    "file": "Fx_Rapidmon_Attack_Projectile.png",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Rapidmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Rapidmon_Attack_Projectile_Hit.png",
    "width": 420,
    "height": 420,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Raremon_Attack_Projectile.png": {
    "file": "Fx_Raremon_Attack_Projectile.png",
    "width": 180,
    "height": 60,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Raremon_Attack_Projectile_Hit.png": {
    "file": "Fx_Raremon_Attack_Projectile_Hit.png",
    "width": 180,
    "height": 120,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Relemon_Attack_Projectile.png": {
    "file": "Fx_Relemon_Attack_Projectile.png",
    "width": 150,
    "height": 50,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Relemon_Attack_Projectile_Hit.png": {
    "file": "Fx_Relemon_Attack_Projectile_Hit.png",
    "width": 150,
    "height": 150,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Renamon_Attack_Projectile.png": {
    "file": "Fx_Renamon_Attack_Projectile.png",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Renamon_Attack_Projectile_Hit.png": {
    "file": "Fx_Renamon_Attack_Projectile_Hit.png",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Roachmon_Attack_Projectile_0.png": {
    "file": "Fx_Roachmon_Attack_Projectile_0.png",
    "width": 32,
    "height": 32,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Roachmon_Attack_Projectile_1.png": {
    "file": "Fx_Roachmon_Attack_Projectile_1.png",
    "width": 30,
    "height": 30,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Roachmon_Attack_Projectile_2.png": {
    "file": "Fx_Roachmon_Attack_Projectile_2.png",
    "width": 30,
    "height": 30,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Roachmon_Attack_Projectile_3.png": {
    "file": "Fx_Roachmon_Attack_Projectile_3.png",
    "width": 30,
    "height": 30,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Rosemon_Attack_Hit.png": {
    "file": "Fx_Rosemon_Attack_Hit.png",
    "width": 600,
    "height": 600,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Sakuyamon_Attack_Projectile_Add.png": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Add.png",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_B.png": {
    "file": "Fx_Sakuyamon_Attack_Projectile_B.png",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_G.png": {
    "file": "Fx_Sakuyamon_Attack_Projectile_G.png",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_Hit.png": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Hit.png",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_Hit_B.png": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Hit_B.png",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_Hit_G.png": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Hit_G.png",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_Hit_R.png": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Hit_R.png",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_Hit_Y.png": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Hit_Y.png",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_R.png": {
    "file": "Fx_Sakuyamon_Attack_Projectile_R.png",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sakuyamon_Attack_Projectile_Y.png": {
    "file": "Fx_Sakuyamon_Attack_Projectile_Y.png",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Salamon_Attack_Projectile_0.png": {
    "file": "Fx_Salamon_Attack_Projectile_0.png",
    "width": 42,
    "height": 42,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Salamon_Attack_Projectile_1.png": {
    "file": "Fx_Salamon_Attack_Projectile_1.png",
    "width": 42,
    "height": 42,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Salamon_Attack_Projectile_Hit.png": {
    "file": "Fx_Salamon_Attack_Projectile_Hit.png",
    "width": 210,
    "height": 210,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Sangomon_Attack_Projectile.png": {
    "file": "Fx_Sangomon_Attack_Projectile.png",
    "width": 40,
    "height": 40,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Scorpiomon_Attack_Projectile.png": {
    "file": "Fx_Scorpiomon_Attack_Projectile.png",
    "width": 360,
    "height": 120,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Seadramon_Attack_Projectile.png": {
    "file": "Fx_Seadramon_Attack_Projectile.png",
    "width": 60,
    "height": 60,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Seadramon_Attack_Projectile_Hit.png": {
    "file": "Fx_Seadramon_Attack_Projectile_Hit.png",
    "width": 240,
    "height": 160,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Seraphimon_Attack_Projectile.png": {
    "file": "Fx_Seraphimon_Attack_Projectile.png",
    "width": 360,
    "height": 120,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Seraphimon_Attack_Projectile_Hit.png": {
    "file": "Fx_Seraphimon_Attack_Projectile_Hit.png",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Shakkoumon_Attack_Hit.png": {
    "file": "Fx_Shakkoumon_Attack_Hit.png",
    "width": 900,
    "height": 600,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Shellmon_Attack_Projectile.png": {
    "file": "Fx_Shellmon_Attack_Projectile.png",
    "width": 180,
    "height": 540,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Fx_ShogunGekomon_Attack_Hit.png": {
    "file": "Fx_ShogunGekomon_Attack_Hit.png",
    "width": 320,
    "height": 160,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_ShogunGekomon_Attack_Projectile.png": {
    "file": "Fx_ShogunGekomon_Attack_Projectile.png",
    "width": 216,
    "height": 92,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Silphymon_Attack_Projectile.png": {
    "file": "Fx_Silphymon_Attack_Projectile.png",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Silphymon_Attack_Projectile_Hit.png": {
    "file": "Fx_Silphymon_Attack_Projectile_Hit.png",
    "width": 390,
    "height": 260,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Sistermon_Ciel_Attack_Hit.png": {
    "file": "Fx_Sistermon_Ciel_Attack_Hit.png",
    "width": 260,
    "height": 260,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Sistermon_Noir_Attack_Hit_A.png": {
    "file": "Fx_Sistermon_Noir_Attack_Hit_A.png",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Sistermon_Noir_Attack_Hit_B.png": {
    "file": "Fx_Sistermon_Noir_Attack_Hit_B.png",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Skadimon_Attack_Hit_A.png": {
    "file": "Fx_Skadimon_Attack_Hit_A.png",
    "width": 90,
    "height": 90,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Skadimon_Attack_Hit_B.png": {
    "file": "Fx_Skadimon_Attack_Hit_B.png",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Skadimon_Attack_Hit_C.png": {
    "file": "Fx_Skadimon_Attack_Hit_C.png",
    "width": 70,
    "height": 70,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Skadimon_Attack_Hit_D.png": {
    "file": "Fx_Skadimon_Attack_Hit_D.png",
    "width": 70,
    "height": 70,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_SkullKnightmon_Attack_Hit.png": {
    "file": "Fx_SkullKnightmon_Attack_Hit.png",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_SlashAngemon_Projectile.png": {
    "file": "Fx_SlashAngemon_Projectile.png",
    "width": 480,
    "height": 480,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Fx_SlashAngemon_Projectile_Hit.png": {
    "file": "Fx_SlashAngemon_Projectile_Hit.png",
    "width": 540,
    "height": 540,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Solarmon_Attack_Projectile.png": {
    "file": "Fx_Solarmon_Attack_Projectile.png",
    "width": 256,
    "height": 128,
    "cols": 4,
    "rows": 2,
    "frames": 8
  },
  "Fx_Starmon_Attack_Projectile.png": {
    "file": "Fx_Starmon_Attack_Projectile.png",
    "width": 120,
    "height": 40,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Stingmon_Attack_Hit_0.png": {
    "file": "Fx_Stingmon_Attack_Hit_0.png",
    "width": 200,
    "height": 200,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Stingmon_Attack_Hit_1.png": {
    "file": "Fx_Stingmon_Attack_Hit_1.png",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Sunflowmon_Attack_Projectile.png": {
    "file": "Fx_Sunflowmon_Attack_Projectile.png",
    "width": 140,
    "height": 140,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Sunflowmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Sunflowmon_Attack_Projectile_Hit.png",
    "width": 360,
    "height": 120,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Tankdramon_Attack_Projectile_Hit.png": {
    "file": "Fx_Tankdramon_Attack_Projectile_Hit.png",
    "width": 780,
    "height": 520,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Tankmon_Attack_Projectile.png": {
    "file": "Fx_Tankmon_Attack_Projectile.png",
    "width": 24,
    "height": 24,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Taomon_Attack_Projectile.png": {
    "file": "Fx_Taomon_Attack_Projectile.png",
    "width": 200,
    "height": 200,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Taomon_Attack_Projectile_Hit.png": {
    "file": "Fx_Taomon_Attack_Projectile_Hit.png",
    "width": 480,
    "height": 320,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Tentomon_Attack_Hit.png": {
    "file": "Fx_Tentomon_Attack_Hit.png",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Terriermon_Attack_Projectile.png": {
    "file": "Fx_Terriermon_Attack_Projectile.png",
    "width": 300,
    "height": 100,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Terriermon_Attack_Projectile_Hit.png": {
    "file": "Fx_Terriermon_Attack_Projectile_Hit.png",
    "width": 280,
    "height": 280,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_TiaLudomon_Attack_Projectile.png": {
    "file": "Fx_TiaLudomon_Attack_Projectile.png",
    "width": 240,
    "height": 120,
    "cols": 2,
    "rows": 1,
    "frames": 2
  },
  "Fx_TiaLudomon_Attack_Projectile_Hit.png": {
    "file": "Fx_TiaLudomon_Attack_Projectile_Hit.png",
    "width": 180,
    "height": 180,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Tobiumon_Attack_Projectile.png": {
    "file": "Fx_Tobiumon_Attack_Projectile.png",
    "width": 240,
    "height": 160,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Tobiumon_Attack_Projectile_Hit.png": {
    "file": "Fx_Tobiumon_Attack_Projectile_Hit.png",
    "width": 240,
    "height": 240,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Togemon_Attack_Projectile.png": {
    "file": "Fx_Togemon_Attack_Projectile.png",
    "width": 120,
    "height": 120,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Togemon_Attack_Projectile_Hit.png": {
    "file": "Fx_Togemon_Attack_Projectile_Hit.png",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Tortomon_Attack_Projectile.png": {
    "file": "Fx_Tortomon_Attack_Projectile.png",
    "width": 70,
    "height": 70,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Troopmon_Attack_Hit.png": {
    "file": "Fx_Troopmon_Attack_Hit.png",
    "width": 300,
    "height": 200,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Tumblemon_Attack_Projectile.png": {
    "file": "Fx_Tumblemon_Attack_Projectile.png",
    "width": 40,
    "height": 40,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Tumblemon_Attack_Projectile_Hit.png": {
    "file": "Fx_Tumblemon_Attack_Projectile_Hit.png",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Tuskmon_Attack_Hit.png": {
    "file": "Fx_Tuskmon_Attack_Hit.png",
    "width": 240,
    "height": 80,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Tyrannomon_Attack_Projectile.png": {
    "file": "Fx_Tyrannomon_Attack_Projectile.png",
    "width": 140,
    "height": 140,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Tyrannomon_Attack_Projectile_Hit.png": {
    "file": "Fx_Tyrannomon_Attack_Projectile_Hit.png",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Unimon_Attack_Projectile.png": {
    "file": "Fx_Unimon_Attack_Projectile.png",
    "width": 330,
    "height": 110,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Unimon_Attack_Projectile_Hit.png": {
    "file": "Fx_Unimon_Attack_Projectile_Hit.png",
    "width": 220,
    "height": 220,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Valkyrimon_Attack_Projectile.png": {
    "file": "Fx_Valkyrimon_Attack_Projectile.png",
    "width": 450,
    "height": 150,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Valkyrimon_Attack_Projectile_Hit.png": {
    "file": "Fx_Valkyrimon_Attack_Projectile_Hit.png",
    "width": 600,
    "height": 400,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Vikemon_Attack_Hit_0.png": {
    "file": "Fx_Vikemon_Attack_Hit_0.png",
    "width": 256,
    "height": 256,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Vikemon_Attack_Hit_1.png": {
    "file": "Fx_Vikemon_Attack_Hit_1.png",
    "width": 480,
    "height": 420,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Vikemon_Attack_Hit_2.png": {
    "file": "Fx_Vikemon_Attack_Hit_2.png",
    "width": 720,
    "height": 570,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Vikemon_Attack_Projectile_0.png": {
    "file": "Fx_Vikemon_Attack_Projectile_0.png",
    "width": 240,
    "height": 80,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_Vikemon_Attack_Projectile_1.png": {
    "file": "Fx_Vikemon_Attack_Projectile_1.png",
    "width": 48,
    "height": 35,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Vilemon_Projectile.png": {
    "file": "Fx_Vilemon_Projectile.png",
    "width": 128,
    "height": 128,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_Viximon_Attack_Hit.png": {
    "file": "Fx_Viximon_Attack_Hit.png",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_WarGreymon_Adventure_Attack_Projectile.png": {
    "file": "Fx_WarGreymon_Adventure_Attack_Projectile.png",
    "width": 440,
    "height": 440,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_WarGreymon_Adventure_Attack_Projectile_Hit.png": {
    "file": "Fx_WarGreymon_Adventure_Attack_Projectile_Hit.png",
    "width": 900,
    "height": 900,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Fx_WarGreymon_Attack_Projectile.png": {
    "file": "Fx_WarGreymon_Attack_Projectile.png",
    "width": 440,
    "height": 440,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_WarGreymon_Attack_Projectile_Hit.png": {
    "file": "Fx_WarGreymon_Attack_Projectile_Hit.png",
    "width": 990,
    "height": 990,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_WarGreymon_Attack_Projectile_Hit_B.png": {
    "file": "Fx_WarGreymon_Attack_Projectile_Hit_B.png",
    "width": 200,
    "height": 200,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_WarGrowlmon_Attack_Projectile_0.png": {
    "file": "Fx_WarGrowlmon_Attack_Projectile_0.png",
    "width": 53,
    "height": 54,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_WarGrowlmon_Attack_Projectile_1.png": {
    "file": "Fx_WarGrowlmon_Attack_Projectile_1.png",
    "width": 210,
    "height": 70,
    "cols": 3,
    "rows": 1,
    "frames": 3
  },
  "Fx_WarGrowlmon_Attack_Projectile_Hit.png": {
    "file": "Fx_WarGrowlmon_Attack_Projectile_Hit.png",
    "width": 360,
    "height": 240,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_WarGrowlmon_Attack_Projectile_Hit_0.png": {
    "file": "Fx_WarGrowlmon_Attack_Projectile_Hit_0.png",
    "width": 53,
    "height": 54,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_WarGrowlmon_Attack_Projectile_Hit_1.png": {
    "file": "Fx_WarGrowlmon_Attack_Projectile_Hit_1.png",
    "width": 35,
    "height": 36,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Fx_WaruMonzaemon_Projectile.png": {
    "file": "Fx_WaruMonzaemon_Projectile.png",
    "width": 120,
    "height": 120,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_WereGarurumon_Attack_Hit.png": {
    "file": "Fx_WereGarurumon_Attack_Hit.png",
    "width": 400,
    "height": 400,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Wingdramon_Attack_Projectile.png": {
    "file": "Fx_Wingdramon_Attack_Projectile.png",
    "width": 580,
    "height": 580,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Wingdramon_Attack_Projectile_Hit.png": {
    "file": "Fx_Wingdramon_Attack_Projectile_Hit.png",
    "width": 720,
    "height": 480,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Wormmon_Attack_Projectile.png": {
    "file": "Fx_Wormmon_Attack_Projectile.png",
    "width": 210,
    "height": 210,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Wormmon_Attack_Projectile_Hit.png": {
    "file": "Fx_Wormmon_Attack_Projectile_Hit.png",
    "width": 300,
    "height": 300,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Fx_Yakiimon_Attack_Hit.png": {
    "file": "Fx_Yakiimon_Attack_Hit.png",
    "width": 420,
    "height": 280,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Fx_Youkomon_Attack_Projectile.png": {
    "file": "Fx_Youkomon_Attack_Projectile.png",
    "width": 270,
    "height": 180,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Youkomon_Attack_Projectile_Hit_A.png": {
    "file": "Fx_Youkomon_Attack_Projectile_Hit_A.png",
    "width": 270,
    "height": 270,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Fx_Youkomon_Attack_Projectile_Hit_B.png": {
    "file": "Fx_Youkomon_Attack_Projectile_Hit_B.png",
    "width": 180,
    "height": 120,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Yukimibotamon_Attack_Projectile.png": {
    "file": "Fx_Yukimibotamon_Attack_Projectile.png",
    "width": 100,
    "height": 100,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_Yukimibotamon_Attack_Projectile_Hit.png": {
    "file": "Fx_Yukimibotamon_Attack_Projectile_Hit.png",
    "width": 140,
    "height": 140,
    "cols": 2,
    "rows": 2,
    "frames": 4
  },
  "Fx_ZubaEagermon_Attack_Hit.png": {
    "file": "Fx_ZubaEagermon_Attack_Hit.png",
    "width": 240,
    "height": 240,
    "cols": 3,
    "rows": 3,
    "frames": 7
  },
  "Fx_Zudomon_Attack_Hit_A.png": {
    "file": "Fx_Zudomon_Attack_Hit_A.png",
    "width": 450,
    "height": 300,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Fx_Zudomon_Attack_Projectile.png": {
    "file": "Fx_Zudomon_Attack_Projectile.png",
    "width": 128,
    "height": 384,
    "cols": 1,
    "rows": 3,
    "frames": 3
  },
  "Sheet_Electricity01.png": {
    "file": "Sheet_Electricity01.png",
    "width": 366,
    "height": 366,
    "cols": 3,
    "rows": 3,
    "frames": 8
  },
  "Sheet_Electricity02.png": {
    "file": "Sheet_Electricity02.png",
    "width": 366,
    "height": 244,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Sheet_Electricity03.png": {
    "file": "Sheet_Electricity03.png",
    "width": 366,
    "height": 244,
    "cols": 3,
    "rows": 2,
    "frames": 5
  },
  "Sheet_Fire1.png": {
    "file": "Sheet_Fire1.png",
    "width": 279,
    "height": 222,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Sheet_Fire2.png": {
    "file": "Sheet_Fire2.png",
    "width": 279,
    "height": 222,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Sheet_Smoke_05.png": {
    "file": "Sheet_Smoke_05.png",
    "width": 210,
    "height": 140,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Sheet_wisp01.png": {
    "file": "Sheet_wisp01.png",
    "width": 393,
    "height": 262,
    "cols": 3,
    "rows": 2,
    "frames": 6
  },
  "Skill_Start_000_A.png": {
    "file": "Skill_Start_000_A.png",
    "width": 384,
    "height": 384,
    "cols": 3,
    "rows": 3,
    "frames": 5
  },
  "Skill_Start_000_B.png": {
    "file": "Skill_Start_000_B.png",
    "width": 256,
    "height": 256,
    "cols": 1,
    "rows": 1,
    "frames": 1
  },
  "Skill_Start_000_D.png": {
    "file": "Skill_Start_000_D.png",
    "width": 384,
    "height": 384,
    "cols": 3,
    "rows": 3,
    "frames": 9
  },
  "Skill_Start_000_E.png": {
    "file": "Skill_Start_000_E.png",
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
    "projectile": "Exveemon_Attack_Projectile.png"
  },
  "agumon": {
    "projectile": "Fx_Agumon_Attack_Projectile.png",
    "hit": "Fx_Agumon_Attack_Projectile_Hit.png"
  },
  "akatorimon": {
    "projectile": "Fx_Akatorimon_Attack_Projectile.png",
    "hit": "Fx_Akatorimon_Attack_Projectile_Hit.png"
  },
  "andromon": {
    "projectile": "Fx_Andromon_Attack_Projceile.png",
    "hit": "Fx_Andromon_Attack_Projceile_Hit.png"
  },
  "angemon": {
    "hit": "Fx_Angelmon_Attack_Hit.png"
  },
  "angewomon": {
    "projectile": "Fx_Angelwomon_Attack_Projectile.png",
    "hit": "Fx_Angelwomon_Attack_Projectile_Hit.png"
  },
  "ankiromon": {
    "hit": "Fx_Ankylomon_Attack_Hit.png"
  },
  "aquilamon": {
    "projectile": "Fx_Aquilamon_Attack_Projectile.png",
    "hit": "Fx_Aquilamon_Attack_Projectile_Hit.png"
  },
  "armageddemon": {
    "projectile": "Fx_Armageddemon_Attack_Projectile.png",
    "hit": "Fx_Armageddemon_Attack_Projectile_Hit.png"
  },
  "bakemon": {
    "projectile": "Fx_Bakemon_Attack_Projectile.png"
  },
  "birdramon": {
    "projectile": "Fx_Birdramon_Attack_Projectile.png",
    "hit": "Fx_Birdramon_Attack_Projectile_Hit.png"
  },
  "biyomon": {
    "projectile": "Fx_Biyomon_Attack_Projectile.png",
    "hit": "Fx_Biyomon_Attack_Projectile_Hit.png"
  },
  "bluemeramon": {
    "projectile": "Fx_BlueMeramon_Attack_Projectile.png",
    "hit": "Fx_BlueMeramon_Attack_Projectile_Hit.png"
  },
  "bryweludramon": {
    "projectile": "Fx_BryweLudramon_Attack_Projectile.png",
    "hit": "Fx_BryweLudramon_Attack_Projectile_Hit.png"
  },
  "budmon": {
    "projectile": "Fx_Budmon_Attack_Projectile.png",
    "hit": "Fx_Budmon_Attack_Projectile_Hit.png"
  },
  "bukamon": {
    "hit": "Fx_Bukamon_Attack_Hit.png",
    "projectile": "Fx_Bukamon_Attack_Projectile.png"
  },
  "candlemon": {
    "hit": "Fx_Candlemon_Attack_Hit.png",
    "projectile": "Fx_Candlemon_Projectile.png"
  },
  "cherrymon": {
    "projectile": "Fx_Cherrymon_Attack_Projectile.png"
  },
  "chibomon": {
    "projectile": "Fx_Chibomon_Attack_Projectile.png",
    "hit": "Fx_Chibomon_Attack_Projectile_Hit.png"
  },
  "choromon": {
    "projectile": "Fx_Choromon_Attack_Projectile.png",
    "hit": "Fx_Choromon_Attack_Projectile_Hit.png"
  },
  "cupimon": {
    "projectile": "Fx_Cupimon_Attack_Projectile.png",
    "hit": "Fx_Cupimon_Attack_Projectile_Hit.png"
  },
  "datamon": {
    "projectile": "Fx_Datamon_Attack_Projectile.png"
  },
  "demiveemon": {
    "projectile": "Fx_Chibomon_Attack_Projectile.png",
    "hit": "Fx_Chibomon_Attack_Projectile_Hit.png"
  },
  "demimeramon": {
    "projectile": "Fx_DemiMeramon_Attack_Projectile.png"
  },
  "diablomon": {
    "projectile": "Fx_Diablomon_Attack_Projectile.png"
  },
  "digitamamon": {
    "projectile": "Fx_Digitamamon_Attack_Projectile_A.png",
    "hit": "Fx_Digitamamon_Attack_Projectile_Hit.png"
  },
  "digmon": {
    "projectile": "Fx_Digmon_attack_Projceile.png",
    "hit": "Fx_Digmon_attack_Projceile_Hit.png"
  },
  "dinobeemon": {
    "hit": "Fx_Dinobeemon_Attack_Hit.png"
  },
  "divermon": {
    "projectile": "Fx_Divermon_Attack_Projectile.png"
  },
  "dokugumon": {
    "hit": "Fx_Dokugumon_Attack_Hit.png"
  },
  "dracmon": {
    "projectile": "Fx_Dracmon_Attack_Projectile.png",
    "hit": "Fx_Dracmon_Attack_Projectile_Hit.png"
  },
  "duramon": {
    "hit": "Fx_Duramon_Attack_Hit.png"
  },
  "durandamon": {
    "hit": "Fx_Durandamon_Attack_Hit.png"
  },
  "espimon": {
    "projectile": "Fx_Espimon_Attack_Projectile.png",
    "hit": "Fx_Espimon_Attack_Projectile_Hit.png"
  },
  "etemon": {
    "projectile": "Fx_Etemon_Attack_Projectile.png"
  },
  "flamedramon": {
    "projectile": "Fx_Flamedramon_attack_Projceile.png",
    "hit": "Fx_Flamedramon_attack_Projceile_Hit.png"
  },
  "flarerizamon": {
    "hit": "Fx_Flarelizamon_Attack_Hit.png"
  },
  "flymon": {
    "projectile": "Fx_Flymon_Attack_Projectile.png"
  },
  "frigimon": {
    "hit": "Fx_Frigimon_Attack_Hit.png"
  },
  "fumamon": {
    "hit": "Fx_Fumamon_Attack_Hit.png"
  },
  "gabumon": {
    "hit": "Fx_Gabumon_Attack_Hit.png"
  },
  "gallantmon": {
    "projectile": "Fx_Gallantmon_Attack_Projectile_1.png",
    "hit": "Fx_Gallantmon_Attack_Projectile_Hit.png"
  },
  "gargomon": {
    "hit": "Fx_Gargomon_Attack_Hit.png"
  },
  "garudamon": {
    "projectile": "Fx_Garudamon_Attack_Projectile.png",
    "hit": "Fx_Garudamon_Attack_Projectile_Hit.png"
  },
  "garurumon": {
    "hit": "Fx_Garurumon_Attack_Hit.png"
  },
  "gatomon": {
    "hit": "Fx_Gatomon_Attack_Hit.png"
  },
  "gekomon": {
    "hit": "Fx_Gekomon_Attack_Hit.png",
    "projectile": "Fx_Gekomon_Attack_Projectile.png"
  },
  "gesomon": {
    "projectile": "Fx_Gesomon_Projectile.png",
    "hit": "Fx_Gesomon_Projectile_Hit.png"
  },
  "ghostmon": {
    "hit": "Fx_Ghostmon_Attack_Hit.png",
    "projectile": "Fx_Ghostmon_Projectile.png"
  },
  "gigadramon": {
    "projectile": "Fx_Gigadramon_Projectile.png"
  },
  "gomamon": {
    "hit": "Fx_Gomamon_Attack_Hit_A.png",
    "projectile": "Fx_Gomamon_Attack_Projectile.png"
  },
  "greymon": {
    "hit": "Fx_Greymon_Attack_Projectile_Hit.png"
  },
  "growlmon": {
    "projectile": "Fx_Growlmon_Attack_Projectile.png",
    "hit": "Fx_Growlmon_Attack_Projectile_Hit.png"
  },
  "guardromon": {
    "hit": "Fx_Guardromon_Attack_Projectile_Hit.png",
    "projectile": "Fx_Guardromon_Projectile.png"
  },
  "guilmon": {
    "projectile": "Fx_Guilmon_Attack_Projectile.png",
    "hit": "Fx_Guilmon_Attack_Projectile_Hit.png"
  },
  "guardromongold": {
    "projectile": "Fx_Guradromon_Gold_Projectile.png"
  },
  "hagurumon": {
    "projectile": "Fx_Hagurumon_Attack_Projectile.png"
  },
  "halsemon": {
    "projectile": "Fx_Halsemonon_Attack_Projectile.png"
  },
  "hawkmon": {
    "projectile": "Fx_Hawkmon_Attack_Projectile.png",
    "hit": "Fx_Hawkmon_Attack_Projectile_Hit.png"
  },
  "heavyleomon": {
    "hit": "Fx_HeavyLeomon_Attack_Hit.png"
  },
  "herculeskabuterimon": {
    "hit": "Fx_HerculesKabuterimon_Attack_Hit.png"
  },
  "hicommandramon": {
    "projectile": "Fx_Hi-Commandramon_Attack_Projectile.png",
    "hit": "Fx_Hi-Commandramon_Attack_Projectile_Hit.png"
  },
  "hiandromon": {
    "projectile": "Fx_HiAndromon_Attack_Projectile.png",
    "hit": "Fx_HiAndromon_Attack_Projectile_Hit.png"
  },
  "hippogryphonmon": {
    "projectile": "Fx_HippoGryphonmon_Attack_Projectile.png",
    "hit": "Fx_HippoGryphonmon_Attack_Projectile_Hit.png"
  },
  "hoverespimon": {
    "projectile": "Fx_HoverEspimon_Attack_Projectile.png",
    "hit": "Fx_HoverEspimon_Attack_Projectile_Hit.png"
  },
  "hudiemon": {
    "projectile": "Fx_Hudiemon_Attack_Projectile.png"
  },
  "hydramon": {
    "projectile": "Fx_Hydramon_Attack_Projectile.png",
    "hit": "Fx_Hydramon_Attack_Projectile_Hit.png"
  },
  "icemon": {
    "projectile": "Fx_Icemon_Attack_Projectile.png",
    "hit": "Fx_Icemon_Attack_Projectile_Hit.png"
  },
  "ikkakumon": {
    "hit": "Fx_Ikkakumon_Attack_Hit.png",
    "projectile": "Fx_Ikkakumon_Attack_Projectile.png"
  },
  "imperialdramondragonmode": {
    "projectile": "Fx_Imperialdramon_DragonMode_Attack_Projectile.png",
    "hit": "Fx_Imperialdramon_DragonMode_Attack_Projectile_Hit.png"
  },
  "imperialdramonfightermode": {
    "hit": "Fx_Imperialdramon_FighterMode_Attack_Hit.png"
  },
  "jagamon": {
    "projectile": "Fx_Jagamon_Attack_Projectile.png",
    "hit": "Fx_Jagamon_Attack_Projectile_Hit.png"
  },
  "jazardmon": {
    "projectile": "Fx_Jazardmon_Attack_Projectile.png",
    "hit": "Fx_Jazardmon_Attack_Projectile_Hit.png"
  },
  "jazarichmon": {
    "projectile": "Fx_Jazarichmon_Attack_Projectile.png",
    "hit": "Fx_Jazarichmon_Attack_Projectile_Hit.png"
  },
  "kabuterimon": {
    "projectile": "Fx_Kabuterimon_Projectile_Attack.png",
    "hit": "Fx_Kabuterimon_Projectile_Attack_Hit.png"
  },
  "keramon": {
    "projectile": "Fx_Keramon_Attack_Projectile.png"
  },
  "kiwimon": {
    "hit": "Fx_Kiwimon_Attack_Hit.png",
    "projectile": "Fx_Kiwimon_Attack_Projectile.png"
  },
  "kokatorimon": {
    "projectile": "Fx_Kokatorimon_Attack_Projectile.png",
    "hit": "Fx_Kokatorimon_Attack_Projectile_Hit.png"
  },
  "koromon": {
    "projectile": "Fx_Koromon_Attack_Projectile.png",
    "hit": "Fx_Koromon_Attack_Projectile_Hit.png"
  },
  "kyubimon": {
    "projectile": "Fx_Kyubimon_Attack_Projectile.png",
    "hit": "Fx_Kyubimon_Attack_Projectile_Hit_A.png"
  },
  "kyukimon": {
    "hit": "Fx_Kyukimon_Attack_Hit.png"
  },
  "ladydevimon": {
    "hit": "Fx_LadyDevimon_Attack_Hit.png",
    "projectile": "Fx_LadyDevimon_Projectile.png"
  },
  "lalamon": {
    "projectile": "Fx_Lalamon_Attack_Projectile.png",
    "hit": "Fx_Lalamon_Attack_Projectile_Hit.png"
  },
  "lavogaritamon": {
    "projectile": "Fx_Lavogaritamon_Attack_Projectile.png",
    "hit": "Fx_Lavogaritamon_Attack_Projectile_Hit.png"
  },
  "leomon": {
    "projectile": "Fx_Leomon_Attack_Projectile.png"
  },
  "lilamon": {
    "projectile": "Fx_Lilamon_Attack_Projectile.png",
    "hit": "Fx_Lilamon_Attack_Projectile_Hit.png"
  },
  "lillymon": {
    "projectile": "Fx_Lillymon_Attack_Projectile.png",
    "hit": "Fx_Lillymon_Attack_Projectile_Hit.png"
  },
  "machinedramon": {
    "projectile": "Fx_Machinedramon_Attack_Projectile.png",
    "hit": "Fx_Machinedramon_Attack_Projectile_Hit.png"
  },
  "machmon": {
    "projectile": "Fx_Machmon_Attack_Projectile.png"
  },
  "madleomon": {
    "projectile": "Fx_Madleomon_Attack_Projectile.png",
    "hit": "Fx_Madleomon_Attack_Projectile_Hit.png"
  },
  "magnaangemon": {
    "hit": "Fx_MagnaAngemon_Attack_Hit.png"
  },
  "magnadramon": {
    "projectile": "Fx_Magnadramon_Attack_Projectile.png",
    "hit": "Fx_Magnadramon_Attack_Projectile_Hit.png"
  },
  "mammothmon": {
    "hit": "Fx_Mammothmon_Attack_Hit.png"
  },
  "marinbullmon": {
    "projectile": "Fx_MarineBullmon_Attack_Projectile.png",
    "hit": "Fx_MarineBullmon_Attack_Projectile_Hit.png"
  },
  "megagargomon": {
    "projectile": "Fx_MegaGargomon_Attack_Projectile_A.png",
    "hit": "Fx_MegaGargomon_Attack_Projectile_Hit_A.png"
  },
  "megakabuterimon": {
    "projectile": "Fx_MegaKabuterimon_Attack_Projectile.png",
    "hit": "Fx_MegaKabuterimon_Attack_Projectile_Hit.png"
  },
  "megaseadramon": {
    "projectile": "Fx_MegaSeadramon_Attack_Projectile.png",
    "hit": "Fx_MegaSeadramon_Attack_Projectile_Hit_A.png"
  },
  "mekanorimon": {
    "projectile": "Fx_Mekanorimon_Attack_Projectile.png",
    "hit": "Fx_Mekanorimon_Attack_Projectile_Hit.png"
  },
  "meramon": {
    "hit": "Fx_Meramon_Attack_Hit.png"
  },
  "metalgarurumon": {
    "hit": "Fx_MetalGarurumon_Attack_Hit.png"
  },
  "metalgreymon": {
    "projectile": "Fx_MetalGreymon_Attack_Projectile.png",
    "hit": "Fx_MetalGreymon_Attack_Projectile_Hit.png"
  },
  "metalseadramon": {
    "hit": "Fx_MetalSeadramon_Attack_Hit.png"
  },
  "meteormon": {
    "projectile": "Fx_Meteormon_Attack_Projectile.png",
    "hit": "Fx_Meteormon_Attack_Projectile_Hit.png"
  },
  "minomon": {
    "projectile": "Fx_Minomon_Attack_Projectile.png"
  },
  "missimon": {
    "hit": "Fx_Missimon_Attack_Hit.png"
  },
  "mojyamon": {
    "projectile": "Fx_Mojyamon_Attack_Projectile.png"
  },
  "monzaemon": {
    "projectile": "Fx_Monzaemon_Attack_Projectile.png",
    "hit": "Fx_Monzaemon_Attack_Projectile_Hit.png"
  },
  "mushroomon": {
    "projectile": "Fx_Mushroomon_Attack_Projectile.png"
  },
  "myotismon": {
    "projectile": "Fx_Myotismon_Attack_Projectile.png",
    "hit": "Fx_Myotismon_Attack_Projectile_Hit.png"
  },
  "nefertimon": {
    "projectile": "Fx_Nefertimon_attack_Projceile.png"
  },
  "numemon": {
    "hit": "Fx_Numemon_Attack_Hit.png",
    "projectile": "Fx_Numemon_Projectile.png"
  },
  "nyokimon": {
    "projectile": "Fx_Nyokimon_Attack_Projectile.png",
    "hit": "Fx_Nyokimon_Attack_Projectile_Hit.png"
  },
  "oboromon": {
    "hit": "Fx_Oboromon_Attack_Hit.png"
  },
  "octmon": {
    "projectile": "Fx_Octomon_Projectile.png"
  },
  "otamamon": {
    "hit": "Fx_Otamamon_Attack_Hit.png",
    "projectile": "Fx_Otamamon_Attack_Projectile.png"
  },
  "pagumon": {
    "projectile": "Fx_Pagumon_Attack_Projectile.png",
    "hit": "Fx_Pagumon_Attack_Projectile_Hit.png"
  },
  "paildramon": {
    "hit": "Fx_Paildramon_Attack_Hit.png"
  },
  "palmon": {
    "hit": "Fx_Palmon_Attack_Hit_A.png"
  },
  "parrotmon": {
    "hit": "Fx_Parrotmon_Attack_Hit.png"
  },
  "patamon": {
    "projectile": "Fx_Patamon_Attack_Projcetile.png",
    "hit": "Fx_Patamon_Attack_Projcetile_Hit.png"
  },
  "pegasusmon": {
    "projectile": "Fx_Pegasusmon_attack_Projceile.png",
    "hit": "Fx_Pegasusmon_attack_Projceile_Hit.png"
  },
  "petermon": {
    "projectile": "Fx_Petermon_Attack_Projectile.png",
    "hit": "Fx_Petermon_Attack_Projectile_Hit.png"
  },
  "phoenixmon": {
    "projectile": "Fx_Phoenixmon_Attack_Projectile.png",
    "hit": "Fx_Phoenixmon_Attack_Projectile_Hit.png"
  },
  "demidevilmon": {
    "projectile": "Fx_Picodevilmon_Attack_Projectile.png"
  },
  "piedmon": {
    "projectile": "Fx_Piedmon_Attack_Projectile.png",
    "hit": "Fx_Piedmon_Attack_Projectile_Hit.png"
  },
  "pinamon": {
    "projectile": "Fx_Pinamon_Attack_Projectile.png",
    "hit": "Fx_Pinamon_Attack_Projectile_Hit.png"
  },
  "piximon": {
    "projectile": "Fx_Piximon_Projectile.png"
  },
  "polarbearmon": {
    "projectile": "Fx_PolarBearmon_Attack_Projectile.png",
    "hit": "Fx_PolarBearmon_Attack_Projectile_Hit.png"
  },
  "porcupamon": {
    "projectile": "Fx_Porcupamon_Attack_Projectile.png"
  },
  "poromon": {
    "projectile": "Fx_Poromon_Attack_Projectile.png",
    "hit": "Fx_Poromon_Attack_Projectile_Hit.png"
  },
  "pumpkinmon": {
    "projectile": "Fx_Pumpkinmon_Attack_Projectile.png"
  },
  "putimon": {
    "projectile": "Fx_Puttimon_Attack_Projectile.png",
    "hit": "Fx_Puttimon_Attack_Projectile_Hit.png"
  },
  "raijiludomon": {
    "projectile": "Fx_RaijiLudomon_Attack_Projectile.png",
    "hit": "Fx_RaijiLudomon_Attack_Projectile_Hit.png"
  },
  "rapidmon": {
    "projectile": "Fx_Rapidmon_Attack_Projectile.png",
    "hit": "Fx_Rapidmon_Attack_Projectile_Hit.png"
  },
  "raremon": {
    "projectile": "Fx_Raremon_Attack_Projectile.png",
    "hit": "Fx_Raremon_Attack_Projectile_Hit.png"
  },
  "relemon": {
    "projectile": "Fx_Relemon_Attack_Projectile.png",
    "hit": "Fx_Relemon_Attack_Projectile_Hit.png"
  },
  "renamon": {
    "projectile": "Fx_Renamon_Attack_Projectile.png",
    "hit": "Fx_Renamon_Attack_Projectile_Hit.png"
  },
  "roachmon": {
    "projectile": "Fx_Roachmon_Attack_Projectile_0.png"
  },
  "rosemon": {
    "hit": "Fx_Rosemon_Attack_Hit.png"
  },
  "sakuyamon": {
    "projectile": "Fx_Sakuyamon_Attack_Projectile_Add.png",
    "hit": "Fx_Sakuyamon_Attack_Projectile_Hit.png"
  },
  "salamon": {
    "projectile": "Fx_Salamon_Attack_Projectile_0.png",
    "hit": "Fx_Salamon_Attack_Projectile_Hit.png"
  },
  "sangomon": {
    "projectile": "Fx_Sangomon_Attack_Projectile.png"
  },
  "scorpiomon": {
    "projectile": "Fx_Scorpiomon_Attack_Projectile.png"
  },
  "seadramon": {
    "projectile": "Fx_Seadramon_Attack_Projectile.png",
    "hit": "Fx_Seadramon_Attack_Projectile_Hit.png"
  },
  "seraphimon": {
    "projectile": "Fx_Seraphimon_Attack_Projectile.png",
    "hit": "Fx_Seraphimon_Attack_Projectile_Hit.png"
  },
  "shakkoumon": {
    "hit": "Fx_Shakkoumon_Attack_Hit.png"
  },
  "shellmon": {
    "projectile": "Fx_Shellmon_Attack_Projectile.png"
  },
  "shogungekomon": {
    "hit": "Fx_ShogunGekomon_Attack_Hit.png",
    "projectile": "Fx_ShogunGekomon_Attack_Projectile.png"
  },
  "silphymon": {
    "projectile": "Fx_Silphymon_Attack_Projectile.png",
    "hit": "Fx_Silphymon_Attack_Projectile_Hit.png"
  },
  "sistermonciel": {
    "hit": "Fx_Sistermon_Ciel_Attack_Hit.png"
  },
  "sistermonnoir": {
    "hit": "Fx_Sistermon_Noir_Attack_Hit_A.png"
  },
  "skadimon": {
    "hit": "Fx_Skadimon_Attack_Hit_B.png"
  },
  "skullknightmon": {
    "hit": "Fx_SkullKnightmon_Attack_Hit.png"
  },
  "slashangemon": {
    "projectile": "Fx_SlashAngemon_Projectile.png",
    "hit": "Fx_SlashAngemon_Projectile_Hit.png"
  },
  "solarmon": {
    "projectile": "Fx_Solarmon_Attack_Projectile.png"
  },
  "starmon": {
    "projectile": "Fx_Starmon_Attack_Projectile.png"
  },
  "stingmon": {
    "hit": "Fx_Stingmon_Attack_Hit_1.png"
  },
  "sunflowmon": {
    "projectile": "Fx_Sunflowmon_Attack_Projectile.png",
    "hit": "Fx_Sunflowmon_Attack_Projectile_Hit.png"
  },
  "tankdramon": {
    "hit": "Fx_Tankdramon_Attack_Projectile_Hit.png"
  },
  "tankmon": {
    "projectile": "Fx_Tankmon_Attack_Projectile.png"
  },
  "taomon": {
    "projectile": "Fx_Taomon_Attack_Projectile.png",
    "hit": "Fx_Taomon_Attack_Projectile_Hit.png"
  },
  "tentomon": {
    "hit": "Fx_Tentomon_Attack_Hit.png"
  },
  "terriermon": {
    "projectile": "Fx_Terriermon_Attack_Projectile.png",
    "hit": "Fx_Terriermon_Attack_Projectile_Hit.png"
  },
  "tialudomon": {
    "projectile": "Fx_TiaLudomon_Attack_Projectile.png",
    "hit": "Fx_TiaLudomon_Attack_Projectile_Hit.png"
  },
  "tobiumon": {
    "projectile": "Fx_Tobiumon_Attack_Projectile.png",
    "hit": "Fx_Tobiumon_Attack_Projectile_Hit.png"
  },
  "togemon": {
    "projectile": "Fx_Togemon_Attack_Projectile.png",
    "hit": "Fx_Togemon_Attack_Projectile_Hit.png"
  },
  "tortomon": {
    "projectile": "Fx_Tortomon_Attack_Projectile.png"
  },
  "troopmon": {
    "hit": "Fx_Troopmon_Attack_Hit.png"
  },
  "tumblemon": {
    "projectile": "Fx_Tumblemon_Attack_Projectile.png",
    "hit": "Fx_Tumblemon_Attack_Projectile_Hit.png"
  },
  "tuskmon": {
    "hit": "Fx_Tuskmon_Attack_Hit.png"
  },
  "tyrannomon": {
    "projectile": "Fx_Tyrannomon_Attack_Projectile.png",
    "hit": "Fx_Tyrannomon_Attack_Projectile_Hit.png"
  },
  "unimon": {
    "projectile": "Fx_Unimon_Attack_Projectile.png",
    "hit": "Fx_Unimon_Attack_Projectile_Hit.png"
  },
  "valkyrimon": {
    "projectile": "Fx_Valkyrimon_Attack_Projectile.png",
    "hit": "Fx_Valkyrimon_Attack_Projectile_Hit.png"
  },
  "vikemon": {
    "hit": "Fx_Vikemon_Attack_Hit_1.png",
    "projectile": "Fx_Vikemon_Attack_Projectile_0.png"
  },
  "vilemon": {
    "projectile": "Fx_Vilemon_Projectile.png"
  },
  "viximon": {
    "hit": "Fx_Viximon_Attack_Hit.png"
  },
  "wargreymon": {
    "projectile": "Fx_WarGreymon_Attack_Projectile.png",
    "hit": "Fx_WarGreymon_Attack_Projectile_Hit.png"
  },
  "wargrowlmon": {
    "projectile": "Fx_WarGrowlmon_Attack_Projectile_1.png",
    "hit": "Fx_WarGrowlmon_Attack_Projectile_Hit.png"
  },
  "warumonzaemon": {
    "projectile": "Fx_WaruMonzaemon_Projectile.png"
  },
  "weregarurumon": {
    "hit": "Fx_WereGarurumon_Attack_Hit.png"
  },
  "wingdramon": {
    "projectile": "Fx_Wingdramon_Attack_Projectile.png",
    "hit": "Fx_Wingdramon_Attack_Projectile_Hit.png"
  },
  "wormmon": {
    "projectile": "Fx_Wormmon_Attack_Projectile.png",
    "hit": "Fx_Wormmon_Attack_Projectile_Hit.png"
  },
  "yakiimon": {
    "hit": "Fx_Yakiimon_Attack_Hit.png"
  },
  "youkomon": {
    "projectile": "Fx_Youkomon_Attack_Projectile.png",
    "hit": "Fx_Youkomon_Attack_Projectile_Hit_A.png"
  },
  "yukimibotamon": {
    "projectile": "Fx_Yukimibotamon_Attack_Projectile.png",
    "hit": "Fx_Yukimibotamon_Attack_Projectile_Hit.png"
  },
  "zubaeagermon": {
    "hit": "Fx_ZubaEagermon_Attack_Hit.png"
  },
  "zudomon": {
    "hit": "Fx_Zudomon_Attack_Hit_A.png",
    "projectile": "Fx_Zudomon_Attack_Projectile.png"
  },
  "alphamon": {
    "projectile": "Fx_Gallantmon_Attack_Projectile_1.png",
    "hit": "Fx_Alphamon_Attack_Hit.png"
  },
  "megadramon": {
    "projectile": "Fx_Gigadramon_Projectile.png",
    "hit": "Fx_MetalGreymon_Attack_Projectile_Hit.png"
  },
  "blackagumon": {
    "projectile": "Fx_Agumon_Attack_Projectile.png",
    "hit": "Fx_Agumon_Attack_Projectile_Hit.png",
    "tintFilter": "hue-rotate(245deg) saturate(1.25) brightness(0.88)"
  },
  "darktyrannomon": {
    "projectile": "Fx_Tyrannomon_Attack_Projectile.png",
    "hit": "Fx_Tyrannomon_Attack_Projectile_Hit.png",
    "tintFilter": "hue-rotate(235deg) saturate(1.2) brightness(0.86)"
  },
  "blackwargreymon": {
    "projectile": "Fx_WarGreymon_Attack_Projectile.png",
    "hit": "Fx_WarGreymon_Attack_Projectile_Hit.png",
    "tintFilter": "hue-rotate(235deg) saturate(1.25) brightness(0.84)"
  },
  "blackguilmon": {
    "projectile": "Fx_Guilmon_Attack_Projectile.png",
    "hit": "Fx_Guilmon_Attack_Projectile_Hit.png",
    "tintFilter": "hue-rotate(245deg) saturate(1.3) brightness(0.86)"
  },
  "growlmonorange": {
    "projectile": "Fx_Growlmon_Attack_Projectile.png",
    "hit": "Fx_Growlmon_Attack_Projectile_Hit.png"
  },
  "blackmegalogrowmon": {
    "projectile": "Fx_WarGrowlmon_Attack_Projectile_1.png",
    "hit": "Fx_WarGrowlmon_Attack_Projectile_Hit.png",
    "tintFilter": "hue-rotate(230deg) saturate(1.2) brightness(0.85)"
  },
  "chaosdukemon": {
    "projectile": "Fx_Gallantmon_Attack_Projectile_1.png",
    "hit": "Fx_Gallantmon_Attack_Projectile_Hit.png",
    "tintFilter": "hue-rotate(115deg) saturate(1.3) brightness(0.88)"
  },
  "psychemon": {
    "projectile": "Fx_Relemon_Attack_Projectile.png",
    "hit": "Fx_Gabumon_Attack_Hit.png",
    "tintFilter": "hue-rotate(95deg) saturate(1.4)"
  },
  "saberdramon": {
    "projectile": "Fx_Birdramon_Attack_Projectile.png",
    "hit": "Fx_Birdramon_Attack_Projectile_Hit.png",
    "tintFilter": "hue-rotate(245deg) saturate(1.2) brightness(0.85)"
  },
  "tsukaimon": {
    "projectile": "Fx_Patamon_Attack_Projcetile.png",
    "hit": "Fx_Patamon_Attack_Projcetile_Hit.png",
    "tintFilter": "hue-rotate(230deg) saturate(1.25) brightness(0.88)"
  },
  "mikemon": {
    "projectile": "Fx_Battle_Slash_A_Normal.png",
    "hit": "Fx_Gatomon_Attack_Hit.png"
  },
  "blacktailmon": {
    "projectile": "Fx_Battle_Slash_A_Dark.png",
    "hit": "Fx_Gatomon_Attack_Hit.png",
    "tintFilter": "hue-rotate(220deg) brightness(0.86)"
  },
  "redvegiemon": {
    "projectile": "Sheet_Fire1.png",
    "hit": "Fx_Greymon_Attack_Projectile_Hit.png"
  },
  "doumon": {
    "projectile": "Fx_Taomon_Attack_Projectile.png",
    "hit": "Fx_Taomon_Attack_Projectile_Hit.png",
    "tintFilter": "hue-rotate(210deg) brightness(0.88)"
  },
  "kuzuhamon": {
    "projectile": "Fx_Sakuyamon_Attack_Projectile_B.png",
    "hit": "Fx_Sakuyamon_Attack_Projectile_Hit_B.png"
  },
  "veemon": {
    "projectile": "Exveemon_Attack_Projectile.png",
    "hit": "Fx_Battle_Hit_A_Blue.png"
  },
  "magnamon": {
    "projectile": "Fx_Flamedramon_attack_Projceile.png",
    "hit": "Fx_Alphamon_Attack_Hit.png"
  },
  "zubamon": {
    "projectile": "Fx_Gallantmon_Attack_Projectile_1.png",
    "hit": "Fx_ZubaEagermon_Attack_Hit.png"
  },
  "kokuwamon": {
    "projectile": "Sheet_Electricity02.png",
    "hit": "Fx_Tentomon_Attack_Hit.png"
  },
  "kuwagamon": {
    "projectile": "Fx_Battle_Slash_A_Normal.png",
    "hit": "Fx_Kabuterimon_Projectile_Attack_Hit.png"
  },
  "okuwamon": {
    "projectile": "Fx_Battle_Slash_A_Normal.png",
    "hit": "Fx_HerculesKabuterimon_Attack_Hit.png"
  },
  "kokabuterimon": {
    "projectile": "Fx_Kabuterimon_Projectile_Attack.png",
    "hit": "Fx_Kabuterimon_Projectile_Attack_Hit.png"
  },
  "devimon": {
    "projectile": "Fx_Bakemon_Attack_Projectile.png",
    "hit": "Fx_LadyDevimon_Attack_Hit.png"
  },
  "devidramon": {
    "projectile": "Fx_Bakemon_Attack_Projectile.png",
    "hit": "Fx_Member_AT_Hit_Dark_0.png"
  },
  "malomyotismon": {
    "projectile": "Fx_Myotismon_Attack_Projectile.png",
    "hit": "Fx_Armageddemon_Attack_Projectile_Hit.png",
    "tintFilter": "hue-rotate(30deg) saturate(1.2)"
  },
  "phantomon": {
    "projectile": "Fx_Ghostmon_Projectile.png",
    "hit": "Fx_Ghostmon_Attack_Hit.png",
    "tintFilter": "hue-rotate(180deg) brightness(0.9)"
  },
  "knightmon": {
    "projectile": "Fx_Battle_Slash_A_Blue.png",
    "hit": "Fx_Durandamon_Attack_Hit.png"
  },
  "gladimon": {
    "projectile": "Fx_Battle_Thrust_A_Blue.png",
    "hit": "Fx_Member_AT_Hit_Slash_0.png"
  },
  "apollomon": {
    "projectile": "Fx_WarGreymon_Adventure_Attack_Projectile.png",
    "hit": "Fx_WarGreymon_Adventure_Attack_Projectile_Hit.png"
  },
  "dianamon": {
    "projectile": "Fx_Vikemon_Attack_Projectile_0.png",
    "hit": "Fx_Vikemon_Attack_Hit_1.png"
  },
  "minervamon": {
    "projectile": "Fx_Gallantmon_Attack_Projectile_2.png",
    "hit": "Fx_Duramon_Attack_Hit.png"
  },
  "apocalymon": {
    "projectile": "Fx_Armageddemon_Attack_Projectile.png",
    "hit": "Fx_Armageddemon_Attack_Projectile_Hit.png"
  },
  "infermon": {
    "projectile": "Fx_Keramon_Attack_Projectile.png",
    "hit": "Fx_Armageddemon_Attack_Projectile_Hit.png"
  },
  "lavorvomon": {
    "projectile": "Fx_Lavogaritamon_Attack_Projectile.png",
    "hit": "Fx_Lavogaritamon_Attack_Projectile_Hit.png"
  },
  "shoutmon": {
    "projectile": "Sheet_Fire1.png",
    "hit": "Fx_Flarelizamon_Attack_Hit.png"
  },
  "gazimon": {
    "projectile": "Sheet_Electricity03.png",
    "hit": "Fx_Member_AT_Hit_Dark_0.png"
  },
  "aegiomon": {
    "projectile": "Sheet_Electricity01.png",
    "hit": "Fx_Member_AT_Hit_Lightning_0.png"
  },
  "aegiochusmon": {
    "projectile": "Sheet_Electricity02.png",
    "hit": "Fx_Member_AT_Hit_Lightning_1.png"
  },
  "clockmon": {
    "projectile": "Fx_Solarmon_Attack_Projectile.png",
    "hit": "Fx_Andromon_Attack_Projceile_Hit.png"
  },
  "crabmon": {
    "projectile": "Fx_Bukamon_Attack_Projectile.png",
    "hit": "Fx_Ikkakumon_Attack_Hit.png"
  },
  "ebidramon": {
    "projectile": "Fx_Gesomon_Projectile.png",
    "hit": "Fx_Gesomon_Projectile_Hit.png"
  },
  "syakomon": {
    "projectile": "Fx_Sangomon_Attack_Projectile.png",
    "hit": "Fx_Member_AT_Hit_Water.png"
  },
  "gizamon": {
    "projectile": "Fx_Tobiumon_Attack_Projectile.png",
    "hit": "Fx_Seadramon_Attack_Projectile_Hit.png"
  },
  "gekkomon": {
    "projectile": "Fx_Gekomon_Attack_Projectile.png",
    "hit": "Fx_Gekomon_Attack_Hit.png"
  },
  "pristimon": {
    "projectile": "Fx_Koromon_Attack_Projectile.png",
    "hit": "Fx_Pinamon_Attack_Projectile_Hit.png"
  },
  "armadillomon": {
    "projectile": "Fx_Tumblemon_Attack_Projectile.png",
    "hit": "Fx_Ankylomon_Attack_Hit.png"
  },
  "gotsumon": {
    "projectile": "Fx_Meteormon_Attack_Projectile.png",
    "hit": "Fx_Ankylomon_Attack_Hit.png"
  },
  "golemon": {
    "projectile": "Fx_Tumblemon_Attack_Projectile.png",
    "hit": "Fx_Flarelizamon_Attack_Hit.png"
  },
  "ludomon": {
    "projectile": "Fx_TiaLudomon_Attack_Projectile.png",
    "hit": "Fx_TiaLudomon_Attack_Projectile_Hit.png"
  },
  "monochromon": {
    "projectile": "Fx_Tyrannomon_Attack_Projectile.png",
    "hit": "Fx_Tyrannomon_Attack_Projectile_Hit.png"
  },
  "triceramon": {
    "projectile": "Fx_Growlmon_Attack_Projectile.png",
    "hit": "Fx_Ankylomon_Attack_Hit.png"
  },
  "kimeramon": {
    "projectile": "Fx_MetalGreymon_Attack_Projectile.png",
    "hit": "Fx_Lavogaritamon_Attack_Projectile_Hit.png"
  },
  "loaderliomon": {
    "projectile": "Fx_Leomon_Attack_Projectile.png",
    "hit": "Fx_HeavyLeomon_Attack_Hit.png"
  },
  "woodmon": {
    "projectile": "Fx_Cherrymon_Attack_Projectile.png",
    "hit": "Fx_Palmon_Attack_Hit_B.png"
  },
  "puppetmon": {
    "projectile": "Fx_Guardromon_Projectile.png",
    "hit": "Fx_Zudomon_Attack_Hit_A.png"
  },
  "garbagemon": {
    "projectile": "Fx_Numemon_Projectile.png",
    "hit": "Fx_Numemon_Attack_Hit.png"
  },
  "kodokugumon": {
    "projectile": "Fx_Mushroomon_Attack_Projectile.png",
    "hit": "Fx_Dokugumon_Attack_Hit.png"
  },
  "atratusmon": {
    "projectile": "Fx_Bakemon_Attack_Projectile.png",
    "hit": "Fx_SkullKnightmon_Attack_Hit.png"
  },
  "murasamemon": {
    "projectile": "Fx_Battle_Slash_A_Dark.png",
    "hit": "Fx_Oboromon_Attack_Hit.png"
  },
  "chiropmon": {
    "projectile": "Fx_Picodevilmon_Attack_Projectile.png",
    "hit": "Fx_Myotismon_Attack_Projectile_Hit.png"
  },
  "botamon": {
    "projectile": "Fx_Koromon_Attack_Projectile.png",
    "hit": "Fx_Koromon_Attack_Projectile_Hit.png"
  },
  "punimon": {
    "projectile": "Fx_Bukamon_Attack_Projectile.png",
    "hit": "Fx_Member_AT_Hit_Normal.png"
  },
  "pabumon": {
    "projectile": "Fx_Budmon_Attack_Projectile.png",
    "hit": "Fx_Wormmon_Attack_Projectile_Hit.png"
  },
  "yuramon": {
    "projectile": "Fx_Nyokimon_Attack_Projectile.png",
    "hit": "Fx_Nyokimon_Attack_Projectile_Hit.png"
  },
  "pichimon": {
    "projectile": "Fx_Bukamon_Attack_Projectile.png",
    "hit": "Fx_Bukamon_Attack_Hit.png"
  },
  "poyomon": {
    "projectile": "Fx_Patamon_Attack_Projcetile.png",
    "hit": "Fx_Patamon_Attack_Projcetile_Hit.png"
  },
  "leafmon": {
    "projectile": "Fx_Minomon_Attack_Projectile.png",
    "hit": "Fx_Wormmon_Attack_Projectile_Hit.png"
  },
  "pururumon": {
    "projectile": "Fx_Poromon_Attack_Projectile.png",
    "hit": "Fx_Poromon_Attack_Projectile_Hit.png"
  },
  "tsubumon": {
    "projectile": "Fx_Tumblemon_Attack_Projectile.png",
    "hit": "Fx_Tumblemon_Attack_Projectile_Hit.png"
  },
  "jyarimon": {
    "projectile": "Fx_Chibomon_Attack_Projectile.png",
    "hit": "Fx_Guilmon_Attack_Projectile_Hit.png"
  },
  "zerimon": {
    "projectile": "Fx_Terriermon_Attack_Projectile.png",
    "hit": "Fx_Terriermon_Attack_Projectile_Hit.png"
  },
  "kuramon": {
    "projectile": "Fx_Pagumon_Attack_Projectile.png",
    "hit": "Fx_Pagumon_Attack_Projectile_Hit.png"
  },
  "pupumon": {
    "projectile": "Fx_Minomon_Attack_Projectile.png",
    "hit": "Fx_Dokugumon_Attack_Hit.png"
  },
  "puwamon": {
    "projectile": "Fx_Pinamon_Attack_Projectile.png",
    "hit": "Fx_Pinamon_Attack_Projectile_Hit.png"
  },
  "sakumon": {
    "projectile": "Fx_Choromon_Attack_Projectile.png",
    "hit": "Fx_ZubaEagermon_Attack_Hit.png"
  },
  "cotsucomon": {
    "projectile": "Fx_Tumblemon_Attack_Projectile.png",
    "hit": "Fx_Tumblemon_Attack_Projectile_Hit.png"
  },
  "tsumemon": {
    "projectile": "Fx_Keramon_Attack_Projectile.png",
    "hit": "Fx_Member_AT_Hit_Dark_0.png"
  },
  "kakkinmon": {
    "projectile": "Fx_Choromon_Attack_Projectile.png",
    "hit": "Fx_Choromon_Attack_Projectile_Hit.png"
  },
  "sakuttomon": {
    "projectile": "Fx_Choromon_Attack_Projectile.png",
    "hit": "Fx_ZubaEagermon_Attack_Hit.png"
  },
  "tsunomon": {
    "hit": "Fx_Gabumon_Attack_Hit.png"
  },
  "yokomon": {
    "projectile": "Fx_Nyokimon_Attack_Projectile.png",
    "hit": "Fx_Nyokimon_Attack_Projectile_Hit.png"
  },
  "motimon": {
    "projectile": "Fx_Choromon_Attack_Projectile.png",
    "hit": "Fx_Tentomon_Attack_Hit.png"
  },
  "tanemon": {
    "projectile": "Fx_Budmon_Attack_Projectile.png",
    "hit": "Fx_Palmon_Attack_Hit_A.png"
  },
  "tokomon": {
    "projectile": "Fx_Patamon_Attack_Projcetile.png",
    "hit": "Fx_Patamon_Attack_Projcetile_Hit.png"
  },
  "nyaromon": {
    "projectile": "Fx_Salamon_Attack_Projectile_0.png",
    "hit": "Fx_Salamon_Attack_Projectile_Hit.png"
  },
  "upamon": {
    "projectile": "Sheet_Electricity02.png",
    "hit": "Fx_Ankylomon_Attack_Hit.png"
  },
  "gigimon": {
    "projectile": "Fx_Guilmon_Attack_Projectile.png",
    "hit": "Fx_Guilmon_Attack_Projectile_Hit.png"
  },
  "gummymon": {
    "projectile": "Fx_Terriermon_Attack_Projectile.png",
    "hit": "Fx_Terriermon_Attack_Projectile_Hit.png"
  }
};

const AVAILABLE_VFX_FILES = new Set<string>(Object.keys(VFX_SHEETS));

const SKILL_START_BY_ELEMENT: Record<AttackElement, string> = {
  fire: 'Skill_Start_000_A.png',
  ice: 'Skill_Start_000_D.png',
  nature: 'Skill_Start_000_D.png',
  air: 'Skill_Start_000_D.png',
  holy: 'Skill_Start_000_A.png',
  dark: 'Skill_Start_000_D.png',
  weapon: 'Skill_Start_000_A.png',
  hand: 'Skill_Start_000_A.png',
  filth: 'Skill_Start_000_D.png',
  neutral: 'Skill_Start_000_D.png',
};

const FALLBACK_HIT_BY_ELEMENT: Record<AttackElement, string> = {
  fire: 'Fx_Member_AT_Hit_Fire_0.png',
  ice: 'Fx_Member_AT_Hit_Water.png',
  nature: 'Fx_Member_AT_Hit_Poison.png',
  air: 'Fx_Member_AT_Hit_Lightning_0.png',
  holy: 'Fx_Member_AT_Hit_Normal.png',
  dark: 'Fx_Member_AT_Hit_Dark_0.png',
  weapon: 'Fx_Member_AT_Hit_Slash_0.png',
  hand: 'Fx_Member_AT_Hit_Normal.png',
  filth: 'Fx_Numemon_Attack_Hit.png',
  neutral: 'Fx_Member_AT_Hit_Normal.png',
};

const FALLBACK_PROJECTILE_BY_ELEMENT: Partial<Record<AttackElement, string>> = {
  fire: 'Sheet_Fire1.png',
  ice: 'Fx_Member_AT_Trail_Paritcle_Water.png',
  nature: 'Fx_Member_AT_Trail_Paritcle_Leaf.png',
  air: 'Sheet_Electricity01.png',
  holy: 'Fx_Angelwomon_Attack_Projectile.png',
  dark: 'Sheet_wisp01.png',
  weapon: 'Fx_Battle_Thrust_A_Blue.png',
  hand: 'Fx_Battle_Thrust_A_Normal.png',
  filth: 'Fx_Numemon_Projectile.png',
  neutral: 'Fx_Battle_Thrust_A_Normal.png',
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
    const physSheet = resolveAvailableVfx(phys.file) || VFX_SHEETS['Fx_Battle_Hit_A_Normal.png'];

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
    hit: resolveAvailableVfx(hitFile) || VFX_SHEETS['Fx_Battle_Hit_A_Normal.png'],
    tintFilter: speciesEntry?.tintFilter,
  };
}

export function getPreloadVfxFilesForSpecies(speciesIds: (string | undefined)[]): string[] {
  const files = new Set<string>([
    'Skill_Start_000_A.png',
    'Skill_Start_000_D.png',
    'Fx_Battle_Hit_A_Normal.png',
    'Fx_Battle_Hit_A_Blue.png',
    'Fx_Battle_Hit_A_Dark.png',
    'Fx_Battle_Slash_A_Normal.png',
    'Fx_Battle_Slash_A_Dark.png',
    'Fx_Battle_Slash_A_Green.png',
    'Fx_Battle_Slash_A_Blue.png',
    'Fx_Battle_Thrust_A_Normal.png',
    'Fx_Battle_Thrust_A_Dark.png',
    'Fx_Battle_Thrust_A_Blue.png',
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
