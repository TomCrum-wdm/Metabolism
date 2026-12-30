import React from 'react';
import {
  Activity,
  Aperture,
  ArrowUpFromLine,
  Bomb,
  BookOpen,
  Box,
  Bug,
  Camera,
  Clapperboard,
  Cloud,
  CloudLightning,
  Compass,
  Crosshair,
  Disc3,
  Droplets,
  Eraser,
  Eye,
  Flame,
  FolderOpen,
  Gamepad2,
  Gauge,
  Gem,
  Globe2,
  Grid,
  HelpCircle,
  Keyboard,
  Layers,
  LayoutGrid,
  Layers2,
  List,
  Magnet,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Monitor,
  Mountain,
  MousePointer2,
  Orbit,
  Palette,
  PanelBottom,
  PanelLeft,
  PanelRight,
  PanelTop,
  Pause,
  Pickaxe,
  Play,
  Plus,
  Radiation,
  Radio,
  Redo2,
  Rocket,
  RotateCcw,
  Ruler,
  Save,
  Scissors,
  Settings,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Snowflake,
  Sparkles,
  Square,
  Star,
  StepForward,
  Sun,
  Telescope,
  Thermometer,
  Trash2,
  Trees,
  Undo2,
  Unlock,
  Wand2,
  Waves,
  Wind,
  Wrench,
  Zap,
  FlaskConical,
  Film,
  Focus,
  Cpu,
  Home,
  Clock,
  Shield,
  User,
  FileText,
  Sunrise,
  Sunset,
  Moon,
  Volume2,
  Download,
  Copy,
  RefreshCw,
  FastForward,
  Circle,
  CircleDot,
} from 'lucide-react';

export interface StudioMenuIconProps {
  cmdId: string;
  className?: string;
}

const MATERIAL_COLORS: Record<string, string> = {
  'mat:soil': '#4a8f4f',
  'mat:stone': '#7a828f',
  'mat:basalt': '#475569',
  'mat:sandstone': '#c27d57',
  'mat:crystal': '#29d1e0',
  'mat:ice': '#bae6fd',
  'mat:magma': '#ff5500',
  'mat:gold': '#facc15',
  'mat:granite': '#94a3b8',
  'mat:obsidian': '#1e293b',
};

/**
 * Crisp color-coded icon resolver for every Studio Pro menu bar command
 * (used across both list mode and grid card mode dropdowns).
 */
export const StudioMenuIcon: React.FC<StudioMenuIconProps> = ({
  cmdId,
  className = 'w-3.5 h-3.5',
}) => {
  // Material swatches
  if (cmdId.startsWith('mat:')) {
    const color = MATERIAL_COLORS[cmdId] || '#38bdf8';
    return (
      <span
        className="inline-flex items-center justify-center rounded-sm shrink-0 border border-white/20 shadow-xs"
        style={{
          width: '1em',
          height: '1em',
          minWidth: '12px',
          minHeight: '12px',
          backgroundColor: color,
        }}
        title={cmdId}
      >
        <span className="w-1 h-1 rounded-full bg-white/70" />
      </span>
    );
  }

  switch (cmdId) {
    // ── 开始 / 文件 ──
    case 'file:quick_save':
      return <Save className={className} />;
    case 'file:seed_modal':
      return <FolderOpen className={className} />;
    case 'file:reset_planet':
      return <RotateCcw className={className} />;
    case 'file:share_modal':
      return <Share2 className={className} />;
    case 'file:toggle_touch':
      return <Smartphone className={className} />;
    case 'file:return_title':
      return <Home className={className} />;
    case 'file:save_slot_1':
    case 'file:save_slot_2':
    case 'file:save_slot_3':
      return <Save className={className} />;
    case 'file:load_slot_1':
    case 'file:load_slot_2':
    case 'file:load_slot_3':
      return <Download className={className} />;
    case 'file:copy_share_url':
      return <Copy className={className} />;
    case 'file:random_seed_reroll':
      return <RefreshCw className={className} />;
    case 'file:preset_earth_like':
      return <Globe2 className={className} />;
    case 'file:preset_magma_proto':
      return <Flame className={className} />;
    case 'file:preset_cryo_ice':
      return <Snowflake className={className} />;
    case 'file:preset_titan_hydrocarbon':
      return <Droplets className={className} />;

    // ── 编辑 / 偏好 / 画笔 ──
    case 'edit:undo':
      return <Undo2 className={className} />;
    case 'edit:redo':
      return <Redo2 className={className} />;
    case 'edit:clear_water':
      return <Trash2 className={className} />;
    case 'edit:clear_magma':
      return <Flame className={className} />;
    case 'edit:clear_all_fluids':
      return <Trash2 className={className} />;
    case 'edit:clear_all_benchmarks':
    case 'edit:clear_all_boreholes':
      return <Trash2 className={className} />;
    case 'edit:brush_r1':
    case 'edit:brush_r2':
    case 'edit:brush_r4':
    case 'edit:brush_r8':
    case 'edit:brush_r16':
    case 'edit:brush_r32':
      return <Circle className={className} />;
    case 'edit:brush_hardness_soft':
      return <Waves className={className} />;
    case 'edit:brush_hardness_hard':
      return <Box className={className} />;
    case 'edit:pointer_auto':
    case 'edit:pointer_cursor':
    case 'edit:pointer_camera':
    case 'edit:pointer_blast':
    case 'edit:pointer_survey':
    case 'edit:pointer_inspector':
    case 'edit:pointer_native':
      return <MousePointer2 className={className} />;
    case 'edit:open_tool_studio':
      return <Wrench className={className} />;
    case 'edit:open_pointer_picker':
      return <MousePointer2 className={className} />;
    case 'edit:cycle_button_display':
      return <List className={className} />;
    case 'edit:cycle_icon_style':
      return <Palette className={className} />;
    case 'edit:open_settings':
      return <Settings className={className} />;

    // ── 视图 / 相机 / 视口比例 / 正交 ──
    case 'view:next_camera':
      return <Camera className={className} />;
    case 'view:camera_explorer':
      return <Compass className={className} />;
    case 'view:camera_first_person':
      return <Eye className={className} />;
    case 'view:camera_orbit':
      return <Orbit className={className} />;
    case 'view:camera_detail':
      return <Focus className={className} />;
    case 'view:camera_fps':
      return <Gamepad2 className={className} />;
    case 'view:camera_landing':
      return <MapPin className={className} />;
    case 'view:camera_perspective':
      return <Film className={className} />;
    case 'view:camera_compound_eye':
      return <Aperture className={className} />;
    case 'view:focus_cursor':
      return <Crosshair className={className} />;
    case 'view:level_horizon':
      return <RotateCcw className={className} />;
    case 'view:toggle_orbit_unlock':
      return <Unlock className={className} />;
    case 'view:frame_fill':
      return <Maximize2 className={className} />;
    case 'view:frame_square':
      return <Square className={className} />;
    case 'view:frame_wide':
      return <Monitor className={className} />;
    case 'view:frame_free':
      return <LayoutGrid className={className} />;
    case 'view:toggle_wireframe':
      return <Grid className={className} />;
    case 'view:toggle_voxel_edges':
      return <Box className={className} />;
    case 'view:toggle_coord_grid':
      return <Globe2 className={className} />;
    case 'view:toggle_gravity_vectors':
      return <Magnet className={className} />;
    case 'view:toggle_gyro':
      return <Compass className={className} />;
    case 'view:cycle_gyro_style':
      return <Orbit className={className} />;
    case 'view:toggle_triview_quad':
      return <LayoutGrid className={className} />;
    case 'view:add_viewport_pane':
      return <Plus className={className} />;
    case 'view:remove_sub_viewport':
      return <Minus className={className} />;
    case 'view:ortho_top':
    case 'view:ortho_bottom':
    case 'view:ortho_front':
    case 'view:ortho_back':
    case 'view:ortho_right':
    case 'view:ortho_left':
    case 'view:ortho_iso':
      return <Box className={className} />;
    case 'view:loco_walk':
      return <Compass className={className} />;
    case 'view:loco_flight':
      return <Rocket className={className} />;
    case 'view:loco_ortho':
      return <Grid className={className} />;
    case 'view:toggle_pointer_lock':
      return <Crosshair className={className} />;
    case 'cosmos:unlock_frame':
      return <Unlock className={className} />;

    // ── 建模 / 雕刻 / 天灾 / 流体 / 天体操控工具 ──
    case 'tool:carve':
      return <Pickaxe className={className} />;
    case 'tool:build':
      return <Box className={className} />;
    case 'tool:extrude':
      return <ArrowUpFromLine className={className} />;
    case 'tool:smooth':
      return <Waves className={className} />;
    case 'tool:flatten':
      return <Minus className={className} />;
    case 'tool:terraform':
      return <Trees className={className} />;
    case 'tool:volcano':
      return <Mountain className={className} />;
    case 'tool:crystalGrow':
      return <Gem className={className} />;
    case 'tool:bore':
      return <Scissors className={className} />;
    case 'tool:tunnel':
      return <Crosshair className={className} />;
    case 'tool:laser':
      return <Zap className={className} />;
    case 'tool:continuousLaser':
      return <Radio className={className} />;
    case 'tool:megaLaser':
      return <Sun className={className} />;
    case 'tool:explosion':
      return <Bomb className={className} />;
    case 'tool:nuke':
      return <Radiation className={className} />;
    case 'tool:burn':
      return <Flame className={className} />;
    case 'tool:lightning':
      return <CloudLightning className={className} />;
    case 'tool:meteor':
      return <Orbit className={className} />;
    case 'tool:orbitalStrike':
      return <Rocket className={className} />;
    case 'tool:tornado':
      return <Wind className={className} />;
    case 'tool:quake':
      return <Activity className={className} />;
    case 'tool:blackHole':
      return <Disc3 className={className} />;
    case 'tool:worm':
      return <Bug className={className} />;
    case 'tool:water':
      return <Droplets className={className} />;
    case 'tool:magma':
      return <Flame className={className} />;
    case 'tool:geyser':
      return <Sparkles className={className} />;
    case 'tool:freezeBeam':
      return <Snowflake className={className} />;
    case 'tool:paint':
      return <Palette className={className} />;
    case 'tool:drain':
      return <Eraser className={className} />;
    case 'tool:tractorBeam':
      return <Magnet className={className} />;
    case 'tool:manipulateBody':
      return <Wand2 className={className} />;
    case 'tool:launchMoon':
      return <Orbit className={className} />;
    case 'tool:launchPlanet':
      return <Globe2 className={className} />;
    case 'tool:launchStar':
      return <Sun className={className} />;
    case 'tool:launchComet':
      return <Sparkles className={className} />;
    case 'tool:accretionSwarm':
      return <Disc3 className={className} />;
    case 'tool:repulsorWell':
      return <Sun className={className} />;

    // ── 高级地貌塑造与天体沙盘 ──
    case 'sculpt:fill_crater':
      return <Minus className={className} />;
    case 'sculpt:invert_terrain':
      return <RotateCcw className={className} />;
    case 'sculpt:ridge_uplift':
      return <Mountain className={className} />;
    case 'sculpt:rift_valley':
      return <Scissors className={className} />;
    case 'sculpt:island_archipelago':
      return <Globe2 className={className} />;
    case 'sculpt:meteor_cluster':
      return <Orbit className={className} />;
    case 'sculpt:mega_tsunami':
      return <Waves className={className} />;
    case 'sculpt:magma_chamber':
      return <Flame className={className} />;
    case 'sculpt:launch_gas_giant':
      return <CircleDot className={className} />;
    case 'sculpt:launch_neutron_star':
      return <Sun className={className} />;
    case 'sculpt:launch_binary_system':
      return <Orbit className={className} />;
    case 'sculpt:orbital_circularize':
      return <Disc3 className={className} />;
    case 'sculpt:trigger_shatter':
      return <Bomb className={className} />;

    // ── 渲染与流体算法 / 画质 ──
    case 'render:cycle_terrain_mode':
    case 'render:terrain_smooth':
    case 'render:terrain_blocky':
      return <Box className={className} />;
    case 'render:cycle_smooth_algo':
    case 'render:smooth_mc':
    case 'render:smooth_sn':
    case 'render:smooth_mt':
      return <Waves className={className} />;
    case 'render:cycle_blocky_algo':
    case 'render:blocky_mesh':
    case 'render:blocky_instanced':
    case 'render:blocky_dda':
      return <Grid className={className} />;
    case 'render:cycle_fluid_style':
    case 'render:fluid_spheres':
    case 'render:fluid_poly':
      return <Droplets className={className} />;
    case 'render:fluid_hybrid':
      return <Waves className={className} />;
    case 'render:fluid_ssfr':
      return <Sparkles className={className} />;
    case 'render:fluid_metaball':
      return <Disc3 className={className} />;
    case 'render:toggle_atmo_scattering':
      return <Sun className={className} />;
    case 'render:toggle_volumetric_fog':
      return <Cloud className={className} />;
    case 'render:toggle_raytracing':
      return <Sparkles className={className} />;
    case 'render:toggle_ao':
      return <SlidersHorizontal className={className} />;
    case 'render:toggle_bloom':
      return <Sun className={className} />;
    case 'render:res_scale_100':
    case 'render:res_scale_150':
    case 'render:res_scale_50':
      return <Gauge className={className} />;
    case 'render:quality_performance':
      return <Gauge className={className} />;
    case 'render:quality_balanced':
      return <SlidersHorizontal className={className} />;
    case 'render:quality_high':
      return <Sparkles className={className} />;
    case 'render:quality_cinematic':
      return <Film className={className} />;
    case 'render:quality_raytraced':
      return <Sun className={className} />;
    case 'render:open_render_style':
      return <SlidersHorizontal className={className} />;
    case 'render:toggle_hud_compact':
      return <Minimize2 className={className} />;
    case 'render:screenshot':
      return <Aperture className={className} />;
    case 'render:open_director':
      return <Clapperboard className={className} />;
    case 'render:open_atmos':
      return <Cloud className={className} />;

    // ── 地质 / 测绘 / 物理场 / 代谢 / 纪元 / 环境 ──
    case 'geo:cycle_overlay':
      return <Layers className={className} />;
    case 'geo:overlay_material':
      return <Globe2 className={className} />;
    case 'geo:overlay_temperature':
      return <Thermometer className={className} />;
    case 'geo:overlay_pressure':
      return <Gauge className={className} />;
    case 'geo:overlay_density':
      return <Layers2 className={className} />;
    case 'geo:overlay_metabolism':
      return <FlaskConical className={className} />;
    case 'geo:overlay_lod':
      return <Grid className={className} />;
    case 'tool:surveyPin':
      return <MapPin className={className} />;
    case 'tool:surveyTransect':
      return <Ruler className={className} />;
    case 'tool:surveyBorehole':
      return <Layers className={className} />;
    case 'tool:surveyClinometer':
      return <Compass className={className} />;
    case 'geo:open_maps':
      return <MapIcon className={className} />;
    case 'geo:open_survey':
      return <Compass className={className} />;
    case 'geo:drop_benchmark':
      return <MapPin className={className} />;
    case 'geo:drill_borehole':
      return <Layers className={className} />;
    case 'geo:open_metabolism':
      return <FlaskConical className={className} />;
    case 'geo:inject_metabolism':
      return <Sparkles className={className} />;
    case 'geo:toggle_cutaway':
      return <Scissors className={className} />;
    case 'sim:toggle_pause':
      return <Pause className={className} />;
    case 'sim:step_once':
      return <StepForward className={className} />;
    case 'geo:deep_time_step':
      return <Activity className={className} />;
    case 'cosmos:galaxy_gen':
      return <Sparkles className={className} />;

    // 纪元
    case 'epoch:epoch0_accretion':
    case 'epoch:epoch1_magma_ocean':
      return <Flame className={className} />;
    case 'epoch:epoch2_condensation':
      return <Droplets className={className} />;
    case 'epoch:epoch3_tectonic_metabolism':
      return <Activity className={className} />;
    case 'epoch:epoch4_biosphere_homeostasis':
      return <Trees className={className} />;
    case 'epoch:epoch5_senescence':
      return <Sparkles className={className} />;
    case 'epoch:step_1myr':
    case 'epoch:step_50myr':
    case 'epoch:step_100myr':
    case 'epoch:step_500myr':
      return <FastForward className={className} />;
    case 'epoch:trigger_bombardment':
      return <Bomb className={className} />;

    // 环境物理
    case 'env:gravity_zero':
    case 'env:gravity_moon':
    case 'env:gravity_mars':
    case 'env:gravity_earth':
    case 'env:gravity_jupiter':
      return <Magnet className={className} />;
    case 'env:sun_noon':
      return <Sun className={className} />;
    case 'env:sun_dusk':
      return <Sunset className={className} />;
    case 'env:sun_dawn':
      return <Sunrise className={className} />;
    case 'env:sun_midnight':
      return <Moon className={className} />;
    case 'env:sim_speed_quarter':
      return <Pause className={className} />;
    case 'env:sim_speed_1x':
      return <Play className={className} />;
    case 'env:sim_speed_5x':
      return <FastForward className={className} />;

    // ── 窗口 / 工作区 / 布局 ──
    case 'ws:game':
      return <Gamepad2 className={className} />;
    case 'ws:modeling':
      return <Box className={className} />;
    case 'ws:rendering':
      return <Aperture className={className} />;
    case 'ws:video':
      return <Clapperboard className={className} />;
    case 'ws:geology':
      return <Compass className={className} />;
    case 'ws:metabolism':
      return <FlaskConical className={className} />;
    case 'cosmos:workspace':
      return <Orbit className={className} />;
    case 'win:open_quick_popup':
      return <Star className={className} />;
    case 'win:toggle_ribbon':
      return <PanelTop className={className} />;
    case 'win:toggle_quick_bar':
      return <SlidersHorizontal className={className} />;
    case 'win:toggle_left_rail':
      return <PanelLeft className={className} />;
    case 'win:toggle_outliner':
      return <Layers className={className} />;
    case 'win:toggle_properties':
      return <PanelRight className={className} />;
    case 'win:toggle_timeline':
      return <PanelBottom className={className} />;
    case 'win:layout_workstation':
      return <Monitor className={className} />;
    case 'win:layout_observatory':
      return <Telescope className={className} />;
    case 'win:layout_spore':
      return <Gamepad2 className={className} />;
    case 'win:toggle_fullscreen':
      return <Maximize2 className={className} />;
    case 'win:toggle_zen':
      return <Eye className={className} />;
    case 'win:prop_tab_render':
    case 'win:prop_tab_observatory':
    case 'win:prop_tab_gravity':
    case 'win:prop_tab_studio':
    case 'win:prop_tab_system':
      return <SlidersHorizontal className={className} />;

    // ── 帮助 / 诊断 / 定制 ──
    case 'help:shortcuts':
      return <Keyboard className={className} />;
    case 'help:open_quick_manager':
      return <Star className={className} />;
    case 'help:open_debug':
      return <Cpu className={className} />;
    case 'help:open_companion':
      return <BookOpen className={className} />;
    case 'help:open_observatory':
      return <Telescope className={className} />;
    case 'help:toggle_kid_guard':
      return <Shield className={className} />;
    case 'help:coop_role_pilot':
    case 'help:coop_role_geologist':
    case 'help:coop_role_artist':
      return <User className={className} />;
    case 'help:open_hardware_tester':
      return <Cpu className={className} />;
    case 'help:open_audio_settings':
      return <Volume2 className={className} />;
    case 'help:export_diagnostics':
      return <FileText className={className} />;

    default:
      return cmdId.startsWith('custom_tool:') ? (
        <Wrench className={className} />
      ) : (
        <HelpCircle className={className} />
      );
  }
};
