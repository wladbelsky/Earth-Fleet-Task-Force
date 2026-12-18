'use strict';
/* Generated from project.json by tools/gen_properties.py — do not edit by hand */
const WE_PROPERTIES = {
 "schemecolor": {
  "order": 0,
  "text": "ui_browse_properties_scheme_color",
  "type": "color",
  "value": "0.05 0.1 0.18"
 },
 "camera": {
  "order": 1,
  "text": "Camera",
  "type": "combo",
  "value": "cine",
  "options": [
   {
    "label": "Cinematic",
    "value": "cine"
   },
   {
    "label": "Isometric",
    "value": "iso"
   }
  ]
 },
 "shotlength": {
  "order": 2,
  "text": "Shot length, s",
  "type": "slider",
  "min": 15,
  "max": 120,
  "value": 40,
  "condition": "camera.value == 'cine'"
 },
 "zoom": {
  "order": 3,
  "text": "Camera zoom, %",
  "type": "slider",
  "min": 50,
  "max": 250,
  "value": 100
 },
 "isocamera": {
  "order": 4,
  "text": "Isometric camera",
  "type": "combo",
  "value": "static",
  "condition": "camera.value == 'iso'",
  "options": [
   {
    "label": "Static",
    "value": "static"
   },
   {
    "label": "Orbit",
    "value": "orbit"
   },
   {
    "label": "Drift (slow sway)",
    "value": "drift"
   }
  ]
 },
 "cameraangle": {
  "order": 5,
  "text": "Camera angle, °",
  "type": "slider",
  "min": 0,
  "max": 359,
  "value": 135,
  "condition": "camera.value == 'iso'"
 },
 "rotationspeed": {
  "order": 6,
  "text": "Rotation speed, °/s",
  "type": "slider",
  "min": 0.2,
  "max": 10,
  "value": 1,
  "fraction": true,
  "precision": 1,
  "condition": "camera.value == 'iso' && isocamera.value != 'static'"
 },
 "location": {
  "order": 10,
  "text": "Start at",
  "type": "combo",
  "value": "earth",
  "options": [
   {
    "label": "Earth orbit",
    "value": "earth"
   },
   {
    "label": "Lunar orbit",
    "value": "moon"
   },
   {
    "label": "Venus orbit",
    "value": "venus"
   },
   {
    "label": "Mercury orbit",
    "value": "mercury"
   },
   {
    "label": "Mars orbit",
    "value": "mars"
   },
   {
    "label": "Ceres orbit",
    "value": "ceres"
   },
   {
    "label": "Jupiter",
    "value": "jupiter"
   },
   {
    "label": "Europa orbit",
    "value": "europa"
   },
   {
    "label": "Saturn",
    "value": "saturn"
   },
   {
    "label": "Titan orbit",
    "value": "titan"
   },
   {
    "label": "Uranus orbit",
    "value": "uranus"
   },
   {
    "label": "Neptune orbit",
    "value": "neptune"
   },
   {
    "label": "Aldine Yard",
    "value": "yard"
   },
   {
    "label": "The belt, a claim",
    "value": "belt"
   },
   {
    "label": "Occator Works",
    "value": "works"
   },
   {
    "label": "Ninth Hold",
    "value": "hold"
   },
   {
    "label": "Raider den",
    "value": "den"
   },
   {
    "label": "Grimaldi Port",
    "value": "port"
   },
   {
    "label": "Concord Ring",
    "value": "ring"
   },
   {
    "label": "Caldera Anchorage",
    "value": "anchorage"
   },
   {
    "label": "Meridian Spaceport",
    "value": "spaceport"
   },
   {
    "label": "Tharsis Spaceport",
    "value": "marsport"
   },
   {
    "label": "Dawn Vigil",
    "value": "vigil"
   },
   {
    "label": "Thera Depot",
    "value": "depot"
   },
   {
    "label": "The Long Watch",
    "value": "watch"
   },
   {
    "label": "Halcyon Outpost",
    "value": "outpost"
   },
   {
    "label": "Proteus Relay",
    "value": "relay"
   },
   {
    "label": "Raider lair",
    "value": "lair"
   }
  ]
 },
 "quality": {
  "order": 20,
  "text": "Quality",
  "type": "combo",
  "value": "auto",
  "options": [
   {
    "label": "Auto",
    "value": "auto"
   },
   {
    "label": "High",
    "value": "high"
   },
   {
    "label": "Low (weak GPU)",
    "value": "low"
   }
  ]
 },
 "bloom": {
  "order": 21,
  "text": "Bloom (glow)",
  "type": "bool",
  "value": true
 },
 "routemap": {
  "order": 12,
  "text": "Route map",
  "type": "bool",
  "value": true
 },
 "xo": {
  "order": 11,
  "text": "XO flies the missions",
  "type": "bool",
  "value": false
 },
 "interface": {
  "order": 13,
  "text": "Interface (status bar, mission board)",
  "type": "bool",
  "value": true
 },
 "timecontrols": {
  "order": 14,
  "text": "Time controls (TIME, SKIP)",
  "type": "bool",
  "value": false
 },
 "timescale": {
  "order": 14,
  "text": "Time",
  "type": "combo",
  "value": "10",
  "options": [
   {
    "label": "Realistic",
    "value": "1"
   },
   {
    "label": "Brisk",
    "value": "10"
   },
   {
    "label": "Fast",
    "value": "100"
   },
   {
    "label": "Very fast",
    "value": "1000"
   }
  ]
 },
 "music": {
  "order": 15,
  "text": "Guns follow the music",
  "type": "bool",
  "value": true
 },
 "audiosensitivity": {
  "order": 16,
  "text": "Audio sensitivity (%)",
  "type": "slider",
  "value": 100,
  "min": 30,
  "max": 300,
  "step": 10
 },
 "markers": {
  "order": 7,
  "text": "Enemy markers",
  "type": "bool",
  "value": true
 },
 "markersown": {
  "order": 8,
  "text": "Own ship markers (isometric)",
  "type": "bool",
  "value": true
 },
 "markersally": {
  "order": 9,
  "text": "Ally markers (isometric)",
  "type": "bool",
  "value": true
 }
};
