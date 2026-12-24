'use strict';
/* Generated from project.json by tools/gen_properties.py — do not edit by hand */
const WE_PROPERTIES = {
 "audiosensitivity": {
  "index": 17,
  "max": 300,
  "min": 30,
  "order": 117,
  "step": 10,
  "text": "Audio sensitivity (%)",
  "type": "slider",
  "value": 100
 },
 "autohide": {
  "index": 12,
  "order": 112,
  "text": "Hide the interface",
  "type": "bool",
  "value": false
 },
 "bloom": {
  "index": 19,
  "order": 119,
  "text": "Bloom (glow)",
  "type": "bool",
  "value": true
 },
 "camera": {
  "index": 0,
  "options": [
   {
    "label": "Cinematic",
    "value": "cine"
   },
   {
    "label": "Isometric",
    "value": "iso"
   }
  ],
  "order": 100,
  "text": "Camera",
  "type": "combo",
  "value": "cine"
 },
 "cameraangle": {
  "condition": "camera.value == 'iso'",
  "index": 4,
  "max": 359,
  "min": 0,
  "order": 104,
  "text": "Camera angle, °",
  "type": "slider",
  "value": 135
 },
 "interface": {
  "index": 11,
  "order": 111,
  "text": "Interface (status bar, mission board)",
  "type": "bool",
  "value": true
 },
 "isocamera": {
  "condition": "camera.value == 'iso'",
  "index": 3,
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
  ],
  "order": 103,
  "text": "Isometric camera",
  "type": "combo",
  "value": "static"
 },
 "markers": {
  "index": 6,
  "order": 106,
  "text": "Enemy markers",
  "type": "bool",
  "value": true
 },
 "markersally": {
  "index": 8,
  "order": 108,
  "text": "Ally markers (isometric)",
  "type": "bool",
  "value": true
 },
 "markersown": {
  "index": 7,
  "order": 107,
  "text": "Own ship markers (isometric)",
  "type": "bool",
  "value": true
 },
 "music": {
  "index": 16,
  "order": 116,
  "text": "Guns follow the music",
  "type": "bool",
  "value": true
 },
 "quality": {
  "index": 18,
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
  ],
  "order": 118,
  "text": "Quality",
  "type": "combo",
  "value": "auto"
 },
 "rotationspeed": {
  "condition": "camera.value == 'iso' && isocamera.value != 'static'",
  "fraction": true,
  "index": 5,
  "max": 10,
  "min": 0.2,
  "order": 105,
  "precision": 1,
  "text": "Rotation speed, °/s",
  "type": "slider",
  "value": 1
 },
 "routemap": {
  "index": 10,
  "order": 110,
  "text": "Route map",
  "type": "bool",
  "value": true
 },
 "savecode": {
  "index": 20,
  "order": 120,
  "text": "Import save code",
  "type": "textinput",
  "value": ""
 },
 "schemecolor": {
  "order": 0,
  "text": "ui_browse_properties_scheme_color",
  "type": "color",
  "value": "0.05 0.1 0.18"
 },
 "shotlength": {
  "condition": "camera.value == 'cine'",
  "index": 1,
  "max": 120,
  "min": 15,
  "order": 101,
  "text": "Shot length, s",
  "type": "slider",
  "value": 40
 },
 "taskbar": {
  "index": 13,
  "max": 120,
  "min": 0,
  "order": 113,
  "text": "Taskbar space, px",
  "type": "slider",
  "value": 48
 },
 "timecontrols": {
  "index": 15,
  "order": 115,
  "text": "Time controls (TIME, SKIP)",
  "type": "bool",
  "value": false
 },
 "timescale": {
  "index": 14,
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
  ],
  "order": 114,
  "text": "Time",
  "type": "combo",
  "value": "10"
 },
 "xo": {
  "index": 9,
  "order": 109,
  "text": "XO flies the missions",
  "type": "bool",
  "value": false
 },
 "zoom": {
  "index": 2,
  "max": 250,
  "min": 50,
  "order": 102,
  "text": "Camera zoom, %",
  "type": "slider",
  "value": 100
 }
};
