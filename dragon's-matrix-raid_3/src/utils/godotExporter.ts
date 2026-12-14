import JSZip from 'jszip';
import { CustomSpritesMap, SPRITE_SLOTS } from './spriteStore';

const PROJECT_GODOT = `; Engine configuration file for The Matrix's Adventure (Godot 4.3+)
config_version=5

[application]
config/name="The Matrix's Adventure"
run/main_scene="res://scenes/Main.tscn"
config/features=PackedStringArray("4.3", "GL Compatibility")

[display]
window/size/viewport_width=1280
window/size/viewport_height=720
window/stretch/mode="canvas_items"
window/stretch/aspect="expand"
window/handheld/orientation=6

[rendering]
textures/canvas_textures/default_texture_filter=0
renderer/rendering_method="gl_compatibility"
`;

const ORIENTATION_MANAGER_GD = `extends Node
class_name OrientationManager
## Automatically switches between Vertical (Portrait) and Horizontal (Landscape) layouts
## on Mobile, Windows, Mac, and Web builds.

signal orientation_changed(is_portrait: bool)

enum Mode { AUTO, PORTRAIT, LANDSCAPE }
var mode: Mode = Mode.AUTO
var current_is_portrait: bool = false

func _ready() -> void:
\tget_viewport().size_changed.connect(_evaluate_orientation)
\t_evaluate_orientation()

func set_orientation_mode(new_mode: Mode) -> void:
\tmode = new_mode
\t_evaluate_orientation()

func _evaluate_orientation() -> void:
\tvar vp_size := get_viewport().get_visible_rect().size
\tvar next_portrait := false
\tmatch mode:
\t\tMode.PORTRAIT:
\t\t\tnext_portrait = true
\t\tMode.LANDSCAPE:
\t\t\tnext_portrait = false
\t\tMode.AUTO:
\t\t\tnext_portrait = vp_size.y > vp_size.x
\tif next_portrait != current_is_portrait:
\t\tcurrent_is_portrait = next_portrait
\t\temit_signal("orientation_changed", current_is_portrait)
`;

const MATRIX_CIPHER_GD = `extends RefCounted
class_name MatrixCipher
## Client-side dictionary & helper utilities matching The Matrix's Adventure server rules.

enum CipherMode { MOD26, MOD27, SIMPLE_1_26 }

static func get_modulus(mode: CipherMode) -> int:
\treturn 27 if mode == CipherMode.MOD27 else 26

static func get_dictionary(mode: CipherMode) -> Array[Dictionary]:
\tvar dict: Array[Dictionary] = []
\tfor i in range(26):
\t\tvar ch := char(65 + i)
\t\tvar val := (i + 1) if mode == CipherMode.SIMPLE_1_26 else i
\t\tdict.append({"char": ch, "value": val})
\tif mode == CipherMode.MOD27:
\t\tdict.append({"char": "_", "value": 26})
\treturn dict
`;

const GAME_CLIENT_GD = `extends Node
class_name GameClient
## Direct private WebSocket client connecting Godot 4 to the authoritative room server.

signal room_state_updated(room_data: Dictionary)
signal server_error(message: String)

@export var server_ws_url: String = "ws://localhost:3000/ws"
var socket := WebSocketPeer.new()
var player_id: String = ""
var connected := false

func connect_to_server(url: String = "") -> void:
\tif url != "":
\t\tserver_ws_url = url
\tsocket.connect_to_url(server_ws_url)

func _process(_delta: float) -> void:
\tsocket.poll()
\tvar state := socket.get_ready_state()
\tif state == WebSocketPeer.STATE_OPEN:
\t\tif not connected:
\t\t\tconnected = true
\t\twhile socket.get_available_packet_count() > 0:
\t\t\tvar raw := socket.get_packet().get_string_from_utf8()
\t\t\tvar parsed = JSON.parse_string(raw)
\t\t\tif typeof(parsed) == TYPE_DICTIONARY:
\t\t\t\t_handle_packet(parsed)
\telif state == WebSocketPeer.STATE_CLOSED:
\t\tconnected = false

func _handle_packet(pkt: Dictionary) -> void:
\tmatch pkt.get("type", ""):
\t\t"room:joined":
\t\t\tplayer_id = str(pkt.get("playerId", ""))
\t\t\temit_signal("room_state_updated", pkt.get("room", {}))
\t\t"room:state":
\t\t\temit_signal("room_state_updated", pkt.get("room", {}))
\t\t"error":
\t\t\temit_signal("server_error", str(pkt.get("message", "Unknown error")))

func send_payload(payload: Dictionary) -> void:
\tif socket.get_ready_state() == WebSocketPeer.STATE_OPEN:
\t\tsocket.send_text(JSON.stringify(payload))

func create_room(player_name: String, room_name: String, visibility: String, cipher_mode: String) -> void:
\tsend_payload({
\t\t"type": "room:create",
\t\t"playerName": player_name,
\t\t"roomName": room_name,
\t\t"visibility": visibility,
\t\t"cipherMode": cipher_mode
\t})

func join_room(code: String, player_name: String) -> void:
\tsend_payload({"type": "room:join", "code": code.to_upper(), "playerName": player_name})

func choose_matrix(size: int) -> void:
\tsend_payload({"type": "game:choose_matrix", "size": size})

func choose_guide(use_guide: bool) -> void:
\tsend_payload({"type": "game:choose_guide", "useGuide": use_guide})

func submit_miner(matrix: Array, determinant: int) -> void:
\tsend_payload({"type": "game:submit_miner", "matrix": matrix, "determinant": determinant})

func submit_engineer(inverse_matrix: Array) -> void:
\tsend_payload({"type": "game:submit_engineer", "inverseMatrix": inverse_matrix})

func submit_knight(letters: String) -> void:
\tsend_payload({"type": "game:submit_knight", "letters": letters})

func vote_item(item_id: String) -> void:
\tsend_payload({"type": "game:vote_item", "itemId": item_id})
`;

const TOUCH_ARENA_GD = `extends Control
class_name TouchArenaController
## Smooth touch-first arena controller supporting portrait/landscape swap,
## ghost state tinting, and custom sprite loading from res://sprites/.

@onready var orientation_mgr: OrientationManager = $OrientationManager
@onready var client: GameClient = $GameClient

@export var sprite_paths := {
\t"miner": "res://sprites/miner.png",
\t"engineer": "res://sprites/engineer.png",
\t"knight": "res://sprites/knight.png",
\t"ghost": "res://sprites/ghost.png",
\t"kobold": "res://sprites/kobold.png",
\t"bat": "res://sprites/bat.png",
\t"slime": "res://sprites/slime.png",
\t"skeleton": "res://sprites/skeleton.png",
\t"spider": "res://sprites/spider.png",
\t"golem": "res://sprites/golem.png",
\t"wraith": "res://sprites/wraith.png",
\t"brute": "res://sprites/brute.png",
\t"chimera": "res://sprites/chimera.png",
\t"dragon": "res://sprites/dragon.png",
\t"treasure": "res://sprites/treasure.png"
}

func _ready() -> void:
\torientation_mgr.orientation_changed.connect(_on_orientation_changed)
\tclient.room_state_updated.connect(_on_room_state_updated)

func _on_orientation_changed(is_portrait: bool) -> void:
\t# Re-parent or swap container layout between 3-column Landscape and stacked Portrait thumb-zone
\tprint("Orientation switched -> portrait: ", is_portrait)

func _on_room_state_updated(room: Dictionary) -> void:
\tvar teams: Array = room.get("teams", [])
\tfor team in teams:
\t\tif team.get("isGhost", false):
\t\t\t# Swap team sprites to spectral ghost texture
\t\t\tpass
`;

const MAIN_TSCN = `[gd_scene load_steps=5 format=3]

[ext_resource type="Script" path="res://scripts/TouchArenaController.gd" id="1"]
[ext_resource type="Script" path="res://scripts/OrientationManager.gd" id="2"]
[ext_resource type="Script" path="res://scripts/GameClient.gd" id="3"]

[node name="Main" type="Control"]
layout_mode = 3
anchors_preset = 15
anchor_right = 1.0
anchor_bottom = 1.0
script = ExtResource("1")

[node name="OrientationManager" type="Node" parent="."]
script = ExtResource("2")

[node name="GameClient" type="Node" parent="."]
script = ExtResource("3")
`;

export async function downloadGodotProjectBundle(
  customSprites: CustomSpritesMap,
  wsOrigin: string,
): Promise<void> {
  const zip = new JSZip();

  zip.file('project.godot', PROJECT_GODOT);
  zip.file('scenes/Main.tscn', MAIN_TSCN);
  zip.file('scripts/OrientationManager.gd', ORIENTATION_MANAGER_GD);
  zip.file('scripts/MatrixCipher.gd', MATRIX_CIPHER_GD);
  zip.file(
    'scripts/GameClient.gd',
    GAME_CLIENT_GD.replace('ws://localhost:3000/ws', wsOrigin),
  );
  zip.file('scripts/TouchArenaController.gd', TOUCH_ARENA_GD);

  const readmeLines = [
    "The Matrix's Adventure - Godot 4.3+ Starter Project",
    '================================================',
    '1. Open Godot 4.3+ and import project.godot.',
    '2. Place your retro pixel art sprites in res://sprites/ using these filenames:',
    ...SPRITE_SLOTS.map((s) => `   - ${s.id}.png (${s.label} · ${s.recommendedSize})`),
    '3. Texture filter is pre-configured to Nearest (pixel-crisp) in project.godot.',
    `4. GameClient.gd is pre-pointed to: ${wsOrigin}`,
  ];
  zip.file('README_SPRITES.txt', readmeLines.join('\n'));

  // Bundle any user-uploaded sprites directly into res://sprites/
  const spritesFolder = zip.folder('sprites');
  if (spritesFolder) {
    for (const slot of SPRITE_SLOTS) {
      const dataUrl = customSprites[slot.id];
      if (!dataUrl) continue;
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) continue;
      const header = dataUrl.slice(0, commaIdx);
      const base64 = dataUrl.slice(commaIdx + 1);
      const ext = header.includes('webp')
        ? 'webp'
        : header.includes('gif')
          ? 'gif'
          : 'png';
      spritesFolder.file(`${slot.id}.${ext}`, base64, { base64: true });
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'dragons-matrix-raid-godot4.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
