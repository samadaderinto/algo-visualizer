import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { computeTreeLayout } from '@shared/treeLayout';
import type { VisualEdge, VisualNode } from '@shared/types';

interface ThreeGraphViewProps {
  readonly nodes: readonly VisualNode[];
  readonly edges: readonly VisualEdge[];
  readonly isTree?: boolean;
}

function makeLabelSprite(
  text: string,
  isActive: boolean,
  isLight: boolean,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx !== null) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Pill background
    ctx.fillStyle = isActive
      ? isLight
        ? '#09090b'
        : '#ffffff'
      : isLight
        ? 'rgba(255, 255, 255, 0.92)'
        : 'rgba(18, 18, 20, 0.92)';
    ctx.strokeStyle = isActive
      ? isLight
        ? '#09090b'
        : '#ffffff'
      : isLight
        ? '#a1a1aa'
        : '#52525b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(16, 16, canvas.width - 32, canvas.height - 32, 16);
    ctx.fill();
    ctx.stroke();

    // Label text
    ctx.fillStyle = isActive
      ? isLight
        ? '#ffffff'
        : '#09090b'
      : isLight
        ? '#09090b'
        : '#f4f4f5';
    ctx.font = 'bold 34px "SF Mono", Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.15, 0.43, 1);
  return sprite;
}

export function ThreeGraphView({
  nodes,
  edges,
  isTree = false,
}: ThreeGraphViewProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;

    const isLight: boolean = document.documentElement.dataset.theme === 'light';
    const width: number = container.clientWidth || 480;
    const height: number = 260;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isLight ? 0xfafafa : 0x0b0b0c);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.5, 6.5);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(width, height);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);
    } catch {
      return;
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.7;

    const group = new THREE.Group();
    scene.add(group);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const positions = new Map<string, THREE.Vector3>();
    const count: number = Math.max(1, nodes.length);
    const radius: number = 2.1;
    const treeNorm = isTree ? computeTreeLayout(nodes, edges) : null;

    nodes.forEach((node, idx) => {
      let pos: THREE.Vector3;
      if (treeNorm !== null) {
        const p = treeNorm.get(node.id) ?? { x: 0.5, y: 0.5 };
        pos = new THREE.Vector3((p.x - 0.5) * 4.2, (0.5 - p.y) * 2.6, 0);
      } else {
        const angle: number = (idx / count) * Math.PI * 2;
        const yOffset: number = Math.sin(angle * 2) * 0.45;
        pos = new THREE.Vector3(
          Math.cos(angle) * radius,
          yOffset,
          Math.sin(angle) * radius,
        );
      }
      positions.set(node.id, pos);

      const geom = new THREE.SphereGeometry(node.state === 'active' ? 0.24 : 0.18, 20, 20);
      const colorHex: number =
        node.state === 'active'
          ? isLight
            ? 0x09090b
            : 0xffffff
          : node.state === 'frontier'
            ? 0xa1a1aa
            : node.state === 'visited'
              ? isLight
                ? 0xd4d4d8
                : 0x52525b
              : isLight
                ? 0xe4e4e7
                : 0x27272a;
      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      geometries.push(geom);
      materials.push(mat);
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.copy(pos);
      group.add(mesh);

      const textLabel: string =
        node.value !== undefined ? `${node.label}: ${String(node.value)}` : node.label;
      const sprite = makeLabelSprite(textLabel, node.state === 'active', isLight);
      materials.push(sprite.material);
      if (sprite.material.map !== null) textures.push(sprite.material.map);
      sprite.position.set(pos.x, pos.y + 0.46, pos.z);
      group.add(sprite);
    });

    edges.forEach((edge) => {
      if (edge.from === edge.to) return;
      const p1 = positions.get(edge.from);
      const p2 = positions.get(edge.to);
      if (p1 === undefined || p2 === undefined) return;
      const edgeColor: number =
        edge.state === 'active'
          ? isLight
            ? 0x09090b
            : 0xffffff
          : isLight
            ? 0xd4d4d8
            : 0x3f3f46;

      const geom = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const mat = new THREE.LineBasicMaterial({ color: edgeColor });
      geometries.push(geom);
      materials.push(mat);
      const line = new THREE.Line(geom, mat);
      group.add(line);

      if (edge.directed) {
        const dir = new THREE.Vector3().subVectors(p2, p1);
        if (dir.lengthSq() > 1e-6) {
          dir.normalize();
          const arrowPos = new THREE.Vector3().copy(p2).addScaledVector(dir, -0.32);
          const coneGeom = new THREE.ConeGeometry(0.08, 0.22, 10);
          const coneMat = new THREE.MeshBasicMaterial({ color: edgeColor });
          geometries.push(coneGeom);
          materials.push(coneMat);
          const cone = new THREE.Mesh(coneGeom, coneMat);
          cone.position.copy(arrowPos);
          cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
          group.add(cone);
        }
      }

      if (edge.weight !== undefined) {
        const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
        const wSprite = makeLabelSprite(String(edge.weight), edge.state === 'active', isLight);
        wSprite.scale.set(0.65, 0.26, 1);
        materials.push(wSprite.material);
        if (wSprite.material.map !== null) textures.push(wSprite.material.map);
        wSprite.position.set(mid.x, mid.y + 0.18, mid.z);
        group.add(wSprite);
      }
    });

    let frameId = 0;
    const animate = (): void => {
      controls.update();
      renderer?.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer?.dispose();
      container.innerHTML = '';
    };
  }, [nodes, edges]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: 260,
        borderRadius: 6,
        overflow: 'hidden',
        border: '1px solid var(--border)',
      }}
    />
  );
}
