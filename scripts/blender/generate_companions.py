"""Generate private rigged Rae and Zoe toy-character GLBs.

This script deliberately uses approved stylized traits rather than source photos.
It creates cute, rounded, non-photoreal toy-human characters with a shared child
skeleton and a reusable action library for Three.js animation blending.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / ".private" / "companions"
OUT_DIR.mkdir(parents=True, exist_ok=True)


CHARACTERS = {
    "zoe": {
        "display_name": "Zoe",
        "height": 0.93,
        "build": 0.90,
        "shirt": (1.00, 0.80, 0.24, 1.0),
        "shorts": (0.98, 0.66, 0.16, 1.0),
        "shoe": (1.00, 0.96, 0.94, 1.0),
        "shoe_accent": (0.96, 0.63, 0.73, 1.0),
        "backpack": (1.00, 0.78, 0.28, 1.0),
        "eye_width": 0.052,
        "eye_height": 0.024,
        "eye_depth": 0.012,
        "cheek_width": 0.97,
        "hair_style": "bob",
    },
    "rae": {
        "display_name": "Rae",
        "height": 1.00,
        "build": 0.96,
        "shirt": (0.96, 0.42, 0.68, 1.0),
        "shorts": (0.94, 0.31, 0.58, 1.0),
        "shoe": (1.00, 0.94, 0.96, 1.0),
        "shoe_accent": (0.98, 0.52, 0.72, 1.0),
        "backpack": (0.98, 0.63, 0.82, 1.0),
        "eye_width": 0.084,
        "eye_height": 0.046,
        "eye_depth": 0.015,
        "cheek_width": 1.0,
        "hair_style": "pigtail_bangs",
    },
}


ACTION_LENGTHS = {
    "idle": 48,
    "walk": 32,
    "run": 24,
    "turnLeft": 24,
    "turnRight": 24,
    "wave": 42,
    "point": 36,
    "jump": 30,
    "land": 22,
    "ladderClimb": 42,
    "slide": 42,
    "swingSit": 30,
    "swingPump": 48,
    "wallClimb": 42,
    "netGrab": 28,
    "netCrawl": 42,
    "netTurn": 30,
    "netRelease": 28,
    "recover": 34,
}


def clean_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name: str, color: tuple[float, float, float, float], roughness=0.62, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def add_uv(name: str, location, scale, mat, segments=24, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments,
        ring_count=rings,
        location=location,
    )
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    obj.data.materials.append(mat)
    return obj


def add_cube(name: str, location, scale, mat, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        modifier = obj.modifiers.new("Soft edges", "BEVEL")
        modifier.width = bevel
        modifier.segments = 3
    obj.data.materials.append(mat)
    return obj


def add_ellipsoid_between(name: str, start, end, radius: float, mat):
    start_vector = Vector(start)
    end_vector = Vector(end)
    direction = end_vector - start_vector
    midpoint = (start_vector + end_vector) * 0.5
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=midpoint)
    obj = bpy.context.object
    obj.name = name
    obj.scale = (radius, radius * 0.93, direction.length * 0.54)
    obj.rotation_euler = direction.to_track_quat("Z", "Y").to_euler()
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    obj.data.materials.append(mat)
    return obj


def add_curve(name: str, points, bevel_depth: float, mat):
    curve_data = bpy.data.curves.new(name, type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = bevel_depth
    curve_data.bevel_resolution = 3
    spline = curve_data.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for point, coordinate in zip(spline.bezier_points, points):
        point.co = coordinate
        point.handle_left_type = "AUTO"
        point.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    for polygon in bpy.context.object.data.polygons:
        polygon.use_smooth = True
    return bpy.context.object


def create_armature(scale: float):
    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    armature = bpy.context.object
    armature.name = "CompanionRig"
    armature.data.name = "CompanionRig"
    edit_bones = armature.data.edit_bones
    edit_bones.remove(edit_bones[0])

    def bone(name, head, tail, parent=None):
        created = edit_bones.new(name)
        created.head = Vector(head) * scale
        created.tail = Vector(tail) * scale
        if parent:
            created.parent = edit_bones[parent]
        return created

    bone("root", (0, 0, 0), (0, 0, 0.12))
    bone("hips", (0, 0, 0.48), (0, 0, 0.58), "root")
    bone("spine", (0, 0, 0.56), (0, 0, 0.72), "hips")
    bone("chest", (0, 0, 0.70), (0, 0, 0.80), "spine")
    bone("head", (0, 0, 0.78), (0, 0, 0.98), "chest")
    bone("upper_arm.L", (0.15, 0, 0.74), (0.31, 0, 0.68), "chest")
    bone("forearm.L", (0.31, 0, 0.68), (0.43, 0, 0.58), "upper_arm.L")
    bone("upper_arm.R", (-0.15, 0, 0.74), (-0.31, 0, 0.68), "chest")
    bone("forearm.R", (-0.31, 0, 0.68), (-0.43, 0, 0.58), "upper_arm.R")
    bone("thigh.L", (0.09, 0, 0.50), (0.10, 0, 0.29), "hips")
    bone("shin.L", (0.10, 0, 0.29), (0.10, 0, 0.08), "thigh.L")
    bone("thigh.R", (-0.09, 0, 0.50), (-0.10, 0, 0.29), "hips")
    bone("shin.R", (-0.10, 0, 0.29), (-0.10, 0, 0.08), "thigh.R")

    bpy.ops.object.mode_set(mode="POSE")
    for pose_bone in armature.pose.bones:
        pose_bone.rotation_mode = "XYZ"
    bpy.ops.object.mode_set(mode="OBJECT")
    return armature


def weight_to_bone(obj, armature, bone_name: str) -> None:
    if obj.type != "MESH":
        return
    modifier = obj.modifiers.new("Companion rig", "ARMATURE")
    modifier.object = armature
    group = obj.vertex_groups.new(name=bone_name)
    group.add(range(len(obj.data.vertices)), 1.0, "REPLACE")
    obj.parent = armature


def add_character_meshes(config, armature):
    height = config["height"]
    scale = height
    build = config["build"]

    skin = material("Skin", (0.86, 0.62, 0.49, 1.0), roughness=0.78)
    skin_soft = material("Skin soft", (0.94, 0.72, 0.60, 1.0), roughness=0.8)
    blush = material("Blush", (1.0, 0.47, 0.56, 1.0), roughness=0.82)
    hair = material("Hair", (0.035, 0.026, 0.022, 1.0), roughness=0.62)
    sclera = material("Eye whites", (0.95, 0.94, 0.91, 1.0), roughness=0.28)
    iris = material("Irises", (0.16, 0.075, 0.038, 1.0), roughness=0.22)
    pupil = material("Pupils", (0.008, 0.006, 0.005, 1.0), roughness=0.12)
    eye_glint = material("Eye glints", (0.94, 0.97, 1.0, 1.0), roughness=0.08)
    mouth = material("Mouth", (0.32, 0.08, 0.08, 1.0), roughness=0.58)
    brow = material("Brows", (0.07, 0.045, 0.035, 1.0), roughness=0.72)
    shirt = material("Shirt", config["shirt"], roughness=0.76)
    shorts = material("Shorts", config["shorts"], roughness=0.82)
    shoe = material("Shoes", config["shoe"], roughness=0.64)
    shoe_accent = material("Shoe accents", config["shoe_accent"], roughness=0.68)
    backpack = material("Backpack", config["backpack"], roughness=0.7)
    trim = material("Toy trim", (1.0, 0.95, 0.82, 1.0), roughness=0.7)

    parts = []

    def rig(obj, bone_name):
        weight_to_bone(obj, armature, bone_name)
        parts.append(obj)
        return obj

    rig(add_uv("Torso", (0, 0, 0.660 * scale), (0.205 * build * scale, 0.145 * scale, 0.205 * scale), shirt), "spine")
    rig(add_uv("Shorts", (0, 0, 0.49 * scale), (0.205 * build * scale, 0.145 * scale, 0.12 * scale), shorts), "hips")
    rig(add_uv("Neck", (0, 0, 0.785 * scale), (0.07 * scale, 0.06 * scale, 0.08 * scale), skin_soft), "chest")
    rig(add_uv("Backpack", (0, 0.132 * scale, 0.635 * scale), (0.18 * scale, 0.055 * scale, 0.20 * scale), backpack, segments=22, rings=14), "spine")
    for side in (-1, 1):
        rig(add_ellipsoid_between(
            f"BackpackStrapTop.{side}",
            (side * 0.07 * scale, -0.118 * scale, 0.77 * scale),
            (side * 0.12 * scale, -0.126 * scale, 0.64 * scale),
            0.010 * scale,
            trim,
        ), "spine")
        rig(add_ellipsoid_between(
            f"BackpackStrapBottom.{side}",
            (side * 0.12 * scale, -0.126 * scale, 0.64 * scale),
            (side * 0.07 * scale, -0.11 * scale, 0.50 * scale),
            0.010 * scale,
            trim,
        ), "spine")

    head = rig(
        add_uv(
            "Head",
            (0, -0.008 * scale, 0.905 * scale),
            (0.226 * config["cheek_width"] * scale, 0.190 * scale, 0.228 * scale),
            skin_soft,
            segments=32,
            rings=24,
        ),
        "head",
    )

    for side in (-1, 1):
        suffix = "L" if side > 0 else "R"
        rig(add_uv(f"Ear.{suffix}", (side * 0.190 * scale, 0, 0.91 * scale), (0.032 * scale, 0.021 * scale, 0.052 * scale), skin), "head")
        eye_x = side * 0.072 * scale
        eye_y = -0.171 * scale
        eye_z = 0.935 * scale
        rig(add_uv(f"EyeWhite.{suffix}", (eye_x, eye_y, eye_z), (config["eye_width"] * scale, config["eye_depth"] * scale, config["eye_height"] * scale), sclera, segments=20, rings=12), "head")
        rig(add_uv(f"Iris.{suffix}", (eye_x, eye_y - 0.010 * scale, eye_z), (config["eye_width"] * 0.46 * scale, config["eye_depth"] * 0.54 * scale, config["eye_height"] * 0.64 * scale), iris), "head")
        rig(add_uv(f"Pupil.{suffix}", (eye_x, eye_y - 0.016 * scale, eye_z), (config["eye_width"] * 0.22 * scale, config["eye_depth"] * 0.32 * scale, config["eye_height"] * 0.36 * scale), pupil), "head")
        rig(add_uv(f"EyeGlint.{suffix}", (eye_x + side * 0.007 * scale, eye_y - 0.020 * scale, eye_z + 0.006 * scale), (0.0048 * scale, 0.0025 * scale, 0.0048 * scale), eye_glint), "head")
        rig(add_cube(f"Brow.{suffix}", (eye_x, eye_y - 0.006 * scale, eye_z + 0.058 * scale), (config["eye_width"] * 0.72 * scale, 0.004 * scale, 0.005 * scale), brow, bevel=0.004 * scale), "head")
        rig(add_uv(f"Cheek.{suffix}", (side * 0.112 * scale, -0.184 * scale, 0.874 * scale), (0.030 * scale, 0.006 * scale, 0.018 * scale), blush, segments=14, rings=8), "head")

    rig(add_uv("Nose", (0, -0.178 * scale, 0.885 * scale), (0.022 * scale, 0.020 * scale, 0.024 * scale), skin), "head")
    rig(add_curve("Smile", [(-0.050 * scale, -0.180 * scale, 0.84 * scale), (0, -0.191 * scale, 0.824 * scale), (0.050 * scale, -0.180 * scale, 0.84 * scale)], 0.006 * scale, mouth), "head")

    # Hair cap and side panels. Zoe receives a soft bob; Rae gets bangs and playful pigtails.
    rig(add_uv("HairCap", (0, 0.012 * scale, 0.996 * scale), (0.236 * scale, 0.196 * scale, 0.186 * scale), hair), "head")
    for side in (-1, 1):
        rig(add_uv(f"HairSide.{side}", (side * 0.188 * scale, -0.002 * scale, 0.90 * scale), (0.068 * scale, 0.074 * scale, 0.154 * scale), hair), "head")
    if config["hair_style"] == "pigtail_bangs":
        for side in (-1, 1):
            rig(add_uv(f"Pigtail.{side}", (side * 0.292 * scale, 0.012 * scale, 0.885 * scale), (0.108 * scale, 0.074 * scale, 0.118 * scale), hair, segments=22, rings=14), "head")
            rig(add_uv(f"PigtailBand.{side}", (side * 0.226 * scale, -0.010 * scale, 0.902 * scale), (0.038 * scale, 0.018 * scale, 0.030 * scale), backpack, segments=12, rings=8), "head")
    bang_count = 8 if config["hair_style"] == "pigtail_bangs" else 6
    for index in range(bang_count):
        x = (index - (bang_count - 1) / 2) * 0.039 * scale
        length = (0.096 if config["hair_style"] == "pigtail_bangs" else 0.070) * scale
        rig(add_cube(f"Bang.{index}", (x, -0.166 * scale, 0.993 * scale), (0.023 * scale, 0.010 * scale, length), hair, bevel=0.010 * scale), "head")

    # Overlapping ellipsoid limb segments are light enough for WebGL while
    # remaining visually continuous during cross-faded motion.
    limb_specs = [
        ("UpperArm.L", "upper_arm.L", (0.15, 0, 0.74), (0.31, 0, 0.68), 0.072, skin),
        ("Forearm.L", "forearm.L", (0.30, 0, 0.69), (0.44, 0, 0.57), 0.058, skin),
        ("UpperArm.R", "upper_arm.R", (-0.15, 0, 0.74), (-0.31, 0, 0.68), 0.072, skin),
        ("Forearm.R", "forearm.R", (-0.30, 0, 0.69), (-0.44, 0, 0.57), 0.058, skin),
        ("Thigh.L", "thigh.L", (0.09, 0, 0.50), (0.10, 0, 0.28), 0.083, skin),
        ("Shin.L", "shin.L", (0.10, 0, 0.29), (0.10, 0, 0.07), 0.068, skin),
        ("Thigh.R", "thigh.R", (-0.09, 0, 0.50), (-0.10, 0, 0.28), 0.083, skin),
        ("Shin.R", "shin.R", (-0.10, 0, 0.29), (-0.10, 0, 0.07), 0.068, skin),
    ]
    for name, bone_name, start, end, radius, mat in limb_specs:
        rig(add_ellipsoid_between(name, tuple(value * scale for value in start), tuple(value * scale for value in end), radius * scale, mat), bone_name)

    for side in (-1, 1):
        suffix = "L" if side > 0 else "R"
        rig(add_uv(f"Hand.{suffix}", (side * 0.455 * scale, 0, 0.55 * scale), (0.060 * scale, 0.048 * scale, 0.068 * scale), skin_soft), f"forearm.{suffix}")
        rig(add_ellipsoid_between(f"Sleeve.{suffix}", (side * 0.15 * scale, 0, 0.74 * scale), (side * 0.235 * scale, 0, 0.705 * scale), 0.082 * scale, shirt), f"upper_arm.{suffix}")
        rig(add_ellipsoid_between(f"Sock.{suffix}", (side * 0.10 * scale, 0, 0.14 * scale), (side * 0.10 * scale, 0, 0.075 * scale), 0.074 * scale, shoe), f"shin.{suffix}")

    for side in (-1, 1):
        suffix = "L" if side > 0 else "R"
        foot = rig(add_uv(f"Foot.{suffix}", (side * 0.10 * scale, -0.045 * scale, 0.055 * scale), (0.09 * scale, 0.14 * scale, 0.065 * scale), shoe), f"shin.{suffix}")
        accent = rig(add_cube(f"ShoeAccent.{suffix}", (side * 0.10 * scale, -0.15 * scale, 0.072 * scale), (0.071 * scale, 0.015 * scale, 0.018 * scale), shoe_accent, bevel=0.01 * scale), f"shin.{suffix}")
        parts.extend([foot, accent])

    return parts


def pose_values(action_name: str, frame: int, length: int):
    phase = ((frame - 1) / max(1, length - 1)) * math.tau
    swing = math.sin(phase)
    bounce = (1 - math.cos(phase)) * 0.5
    poses = {}

    def rotate(bone, x=0.0, y=0.0, z=0.0):
        poses[bone] = (x, y, z)

    root_z = 0.0
    rotate("spine", x=0.025 * swing)
    rotate("head", y=-0.035 * swing)

    if action_name == "idle":
        root_z = 0.007 * bounce
        rotate("upper_arm.L", y=0.04)
        rotate("upper_arm.R", y=-0.04)
    elif action_name in {"walk", "run"}:
        strength = 0.62 if action_name == "walk" else 0.92
        root_z = (0.015 if action_name == "walk" else 0.028) * abs(swing)
        rotate("thigh.L", x=strength * swing)
        rotate("thigh.R", x=-strength * swing)
        rotate("shin.L", x=max(0, -strength * swing) * 0.72)
        rotate("shin.R", x=max(0, strength * swing) * 0.72)
        rotate("upper_arm.L", x=-strength * 0.62 * swing)
        rotate("upper_arm.R", x=strength * 0.62 * swing)
        rotate("forearm.L", x=-0.18)
        rotate("forearm.R", x=-0.18)
    elif action_name in {"turnLeft", "turnRight"}:
        direction = 1 if action_name == "turnLeft" else -1
        rotate("hips", z=direction * 0.18 * math.sin(phase * 0.5))
        rotate("chest", z=direction * 0.24 * math.sin(phase * 0.5))
        rotate("head", z=-direction * 0.12 * math.sin(phase * 0.5))
    elif action_name == "wave":
        rotate("upper_arm.R", x=-0.25, y=-0.2, z=-1.42)
        rotate("forearm.R", x=0.20, y=-0.1, z=-0.4 + 0.32 * math.sin(phase * 2))
    elif action_name == "point":
        rotate("upper_arm.L", x=-0.15, y=0.05, z=1.28)
        rotate("forearm.L", z=0.16)
    elif action_name == "jump":
        jump = math.sin(((frame - 1) / max(1, length - 1)) * math.pi)
        root_z = 0.17 * max(0, jump)
        rotate("thigh.L", x=-0.30)
        rotate("thigh.R", x=-0.30)
        rotate("shin.L", x=0.52)
        rotate("shin.R", x=0.52)
        rotate("upper_arm.L", z=0.42)
        rotate("upper_arm.R", z=-0.42)
    elif action_name == "land":
        crouch = math.sin(((frame - 1) / max(1, length - 1)) * math.pi)
        root_z = -0.055 * max(0, crouch)
        rotate("thigh.L", x=-0.34 * crouch)
        rotate("thigh.R", x=-0.34 * crouch)
        rotate("shin.L", x=0.62 * crouch)
        rotate("shin.R", x=0.62 * crouch)
    elif action_name in {"ladderClimb", "wallClimb", "netCrawl"}:
        rotate("upper_arm.L", x=-0.64 - 0.30 * swing, z=0.24)
        rotate("upper_arm.R", x=-0.64 + 0.30 * swing, z=-0.24)
        rotate("forearm.L", x=-0.56)
        rotate("forearm.R", x=-0.56)
        rotate("thigh.L", x=0.45 * swing)
        rotate("thigh.R", x=-0.45 * swing)
        rotate("shin.L", x=max(0.0, -0.62 * swing))
        rotate("shin.R", x=max(0.0, 0.62 * swing))
        root_z = 0.035 * bounce
    elif action_name == "slide":
        rotate("hips", x=-0.20)
        rotate("thigh.L", x=-1.10)
        rotate("thigh.R", x=-1.10)
        rotate("shin.L", x=0.18)
        rotate("shin.R", x=0.18)
        rotate("upper_arm.L", z=0.22)
        rotate("upper_arm.R", z=-0.22)
    elif action_name in {"swingSit", "swingPump"}:
        pump = 0.0 if action_name == "swingSit" else swing
        rotate("thigh.L", x=-1.03 + 0.28 * pump)
        rotate("thigh.R", x=-1.03 + 0.28 * pump)
        rotate("shin.L", x=0.70 + 0.42 * pump)
        rotate("shin.R", x=0.70 + 0.42 * pump)
        rotate("upper_arm.L", x=-1.00, z=0.20)
        rotate("upper_arm.R", x=-1.00, z=-0.20)
    elif action_name == "netGrab":
        rotate("upper_arm.L", x=-1.08, z=0.20)
        rotate("upper_arm.R", x=-1.08, z=-0.20)
        rotate("forearm.L", x=-0.42)
        rotate("forearm.R", x=-0.42)
    elif action_name == "netTurn":
        rotate("hips", z=0.36 * math.sin(phase * 0.5))
        rotate("chest", z=0.26 * math.sin(phase * 0.5))
        rotate("upper_arm.L", x=-0.82, z=0.18)
        rotate("upper_arm.R", x=-0.82, z=-0.18)
    elif action_name == "netRelease":
        relax = 1 - ((frame - 1) / max(1, length - 1))
        rotate("upper_arm.L", x=-0.88 * relax, z=0.18 * relax)
        rotate("upper_arm.R", x=-0.88 * relax, z=-0.18 * relax)
    elif action_name == "recover":
        settle = math.sin(((frame - 1) / max(1, length - 1)) * math.pi)
        root_z = -0.035 * settle
        rotate("upper_arm.L", z=0.32 * settle)
        rotate("upper_arm.R", z=-0.32 * settle)

    return poses, root_z


def create_actions(armature) -> None:
    armature.animation_data_create()
    for action_name, length in ACTION_LENGTHS.items():
        action = bpy.data.actions.new(action_name)
        action.use_fake_user = True
        armature.animation_data.action = action
        for frame in range(1, length + 1):
            for pose_bone in armature.pose.bones:
                pose_bone.rotation_euler = (0.0, 0.0, 0.0)
                pose_bone.location = (0.0, 0.0, 0.0)
            rotations, root_z = pose_values(action_name, frame, length)
            armature.pose.bones["root"].location.z = root_z
            for bone_name, rotation in rotations.items():
                armature.pose.bones[bone_name].rotation_euler = rotation
            for pose_bone in armature.pose.bones:
                pose_bone.keyframe_insert("rotation_euler", frame=frame, group=pose_bone.name)
                pose_bone.keyframe_insert("location", frame=frame, group=pose_bone.name)
        action.frame_range = (1, length)
    armature.animation_data.action = bpy.data.actions["idle"]


def export_character(character_id: str, config: dict) -> dict:
    clean_scene()
    armature = create_armature(config["height"])
    add_character_meshes(config, armature)
    create_actions(armature)

    scene = bpy.context.scene
    scene.render.fps = 30
    scene["character_id"] = character_id
    scene["display_name"] = config["display_name"]
    scene["privacy"] = "local-only"
    scene["signature"] = "small almond eyes" if character_id == "zoe" else "larger expressive eyes and bangs"

    blend_path = OUT_DIR / f"{character_id}.blend"
    glb_path = OUT_DIR / f"{character_id}.glb"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_apply=True,
    )
    return {
        "id": character_id,
        "displayName": config["display_name"],
        "glb": glb_path.name,
        "blend": blend_path.name,
        "heightMeters": config["height"],
        "animations": sorted(ACTION_LENGTHS),
        "privacy": "local-only",
    }


def main() -> None:
    exports = [export_character(character_id, config) for character_id, config in CHARACTERS.items()]
    manifest = {
        "generatedBy": "scripts/blender/generate_companions.py",
        "privacy": "local-only",
        "sharedAnimationLibrary": sorted(ACTION_LENGTHS),
        "characters": exports,
    }
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
