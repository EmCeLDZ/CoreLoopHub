'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Box, Grid3X3, Moon, RotateCw, Sun } from 'lucide-react';
import type * as THREE from 'three';

interface FbxPreview3DProps {
  src: string;
  fileName: string;
}

export function FbxPreview3D({ src, fileName }: FbxPreview3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rootGroupRef = useRef<THREE.Object3D | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const autoRotateRef = useRef(true);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wireframe, setWireframe] = useState(false);
  const [clayMode, setClayMode] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [lightStudio, setLightStudio] = useState(false);
  const [triCount, setTriCount] = useState<number | null>(null);
  const originalMatsRef = useRef<Map<THREE.Mesh, THREE.Material | THREE.Material[]>>(new Map());
  const clayMatRef = useRef<THREE.Material | null>(null);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const obj = rootGroupRef.current;
    if (!obj) return;
    obj.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (clayMode && clayMatRef.current) {
        mesh.material = clayMatRef.current;
      } else {
        const orig = originalMatsRef.current.get(mesh);
        if (orig) mesh.material = orig;
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m && 'wireframe' in m) {
          (m as THREE.MeshStandardMaterial).wireframe = wireframe;
          m.needsUpdate = true;
        }
      });
    });
  }, [wireframe, clayMode]);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let cleanupFns: Array<() => void> = [];

    const container = containerRef.current;
    if (!container) return;

    setLoading(true);
    setError(null);
    setTriCount(null);

    (async () => {
      try {
        const THREE_MOD = await import('three');
        const { OrbitControls } = await import(
          'three/examples/jsm/controls/OrbitControls.js'
        );
        const { RoomEnvironment } = await import(
          'three/examples/jsm/environments/RoomEnvironment.js'
        );
        const isObj = /\.obj$/i.test(fileName.split('?')[0]);

        if (cancelled || !containerRef.current) return;

        const width = container.clientWidth || 640;
        const height = container.clientHeight || 420;

        const scene = new THREE_MOD.Scene();
        scene.background = new THREE_MOD.Color('#0b101b');
        sceneRef.current = scene;

        const camera = new THREE_MOD.PerspectiveCamera(45, width / height, 0.01, 10000);
        camera.position.set(3, 2, 4);

        const renderer = new THREE_MOD.WebGLRenderer({ antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        renderer.outputColorSpace = THREE_MOD.SRGBColorSpace;
        renderer.toneMapping = THREE_MOD.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.25;
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        // Studio IBL environment — niezbędne, żeby materiały metaliczne / PBR z FBX nie były czarne!
        const pmrem = new THREE_MOD.PMREMGenerator(renderer);
        const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environment = envTex;

        const ambient = new THREE_MOD.AmbientLight(0xffffff, 0.75);
        scene.add(ambient);

        const hemi = new THREE_MOD.HemisphereLight(0xf8fafc, 0x334155, 1.4);
        scene.add(hemi);

        const keyLight = new THREE_MOD.DirectionalLight(0xffffff, 2.2);
        keyLight.position.set(6, 10, 7);
        scene.add(keyLight);

        const fillLight = new THREE_MOD.DirectionalLight(0xe0f2fe, 1.2);
        fillLight.position.set(-7, 5, 4);
        scene.add(fillLight);

        const rimLight = new THREE_MOD.DirectionalLight(0x38bdf8, 1.0);
        rimLight.position.set(-4, 6, -8);
        scene.add(rimLight);

        const grid = new THREE_MOD.GridHelper(10, 20, 0x334155, 0x1e293b);
        scene.add(grid);
        gridRef.current = grid;

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.autoRotate = autoRotateRef.current;
        controls.autoRotateSpeed = 1.4;

        let loadedObject: THREE.Object3D;
        if (isObj) {
          const { OBJLoader } = await import('three/examples/jsm/loaders/OBJLoader.js');
          const loader = new OBJLoader();
          loadedObject = await loader.loadAsync(src);
        } else {
          const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
          const loader = new FBXLoader();
          loadedObject = await loader.loadAsync(src);
        }

        if (cancelled) return;

        // Fallback material dla czystych siatek oraz materiałów FBX importowanych jako czarne
        let triangles = 0;
        const fallbackMat = new THREE_MOD.MeshStandardMaterial({
          color: 0xb8c4d4,
          roughness: 0.45,
          metalness: 0.2,
          side: THREE_MOD.DoubleSide,
        });
        clayMatRef.current = fallbackMat;
        const origMap = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
        let allMaterialsBlack = true;
        let meshCount = 0;

        loadedObject.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh) return;
          meshCount += 1;
          if (mesh.geometry) {
            if (mesh.geometry.index) {
              triangles += mesh.geometry.index.count / 3;
            } else if (mesh.geometry.attributes.position) {
              triangles += mesh.geometry.attributes.position.count / 3;
            }
          }
          if (!mesh.material) {
            mesh.material = fallbackMat;
            allMaterialsBlack = false;
          } else {
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((mat) => {
              const std = mat as THREE.MeshStandardMaterial;
              if (std) {
                std.side = THREE_MOD.DoubleSide;
                const hasTex = Boolean(std.map);
                const lum = std.color ? std.color.r + std.color.g + std.color.b : 1;
                if (hasTex || lum > 0.12) {
                  allMaterialsBlack = false;
                } else if (std.color) {
                  // Lekko rozjaśnij kompletnie czarny materiał bez tekstury z FBX
                  std.color.setHex(0x94a3b8);
                  std.needsUpdate = true;
                }
              }
            });
          }
          origMap.set(mesh, mesh.material);
        });
        originalMatsRef.current = origMap;
        if (meshCount > 0 && allMaterialsBlack) {
          setClayMode(true);
        }

        // Centrowanie i dopasowanie kamery do Box3 modelu
        const box = new THREE_MOD.Box3().setFromObject(loadedObject);
        const size = box.getSize(new THREE_MOD.Vector3());
        const center = box.getCenter(new THREE_MOD.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);

        // Normalizacja skali do ~2.5 jednostki, aby kamera i grid działały niezależnie od cm/m
        const targetSize = 2.5;
        const scale = targetSize / maxDim;
        loadedObject.scale.multiplyScalar(scale);
        loadedObject.position.sub(center.multiplyScalar(scale));
        const normalizedBox = new THREE_MOD.Box3().setFromObject(loadedObject);
        loadedObject.position.y -= normalizedBox.min.y;

        scene.add(loadedObject);
        rootGroupRef.current = loadedObject;
        setTriCount(Math.round(triangles));

        camera.position.set(2.8, 2.0, 3.2);
        controls.target.set(0, Math.max((size.y * scale) * 0.45, 0.3), 0);
        controls.update();

        setLoading(false);

        const resizeObserver = new ResizeObserver(() => {
          if (!containerRef.current) return;
          const w = containerRef.current.clientWidth;
          const h = containerRef.current.clientHeight;
          if (w > 0 && h > 0) {
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
          }
        });
        resizeObserver.observe(container);

        const animate = () => {
          rafId = requestAnimationFrame(animate);
          controls.autoRotate = autoRotateRef.current;
          controls.update();
          renderer.render(scene, camera);
        };
        animate();

        cleanupFns = [
          () => cancelAnimationFrame(rafId),
          () => resizeObserver.disconnect(),
          () => controls.dispose(),
          () => envTex.dispose(),
          () => pmrem.dispose(),
          () => renderer.dispose(),
        ];
      } catch (err) {
        if (!cancelled) {
          console.error('3D preview error:', err);
          setError(
            'Nie udało się wczytać tego pliku 3D w przeglądarce. Jeśli model ma niestandardową kompresję lub jest duży, pobierz go z Dysku Google.'
          );
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      cleanupFns.forEach((fn) => fn());
      rootGroupRef.current = null;
      sceneRef.current = null;
      gridRef.current = null;
    };
  }, [src, fileName]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (scene) {
      import('three').then((THREE_MOD) => {
        scene.background = new THREE_MOD.Color(lightStudio ? '#e2e8f0' : '#070a10');
      });
    }
  }, [lightStudio]);

  return (
    <div className="space-y-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0d121c] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setClayMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
              clayMode
                ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.15)] text-white'
                : 'border-slate-700 bg-[#0b0e14] text-slate-300 hover:text-white'
            }`}
            title="Przełącz neutralny jasnoszary materiał (pomaga, gdy FBX nie ma tekstur)"
          >
            <Box className="h-3.5 w-3.5" />
            Clay: {clayMode ? 'WŁ' : 'WYŁ'}
          </button>
          <button
            type="button"
            onClick={() => setWireframe((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
              wireframe
                ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.15)] text-white'
                : 'border-slate-700 bg-[#0b0e14] text-slate-300 hover:text-white'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            Siatka: {wireframe ? 'WŁ' : 'WYŁ'}
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
              autoRotate
                ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.15)] text-white'
                : 'border-slate-700 bg-[#0b0e14] text-slate-400 hover:text-white'
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" />
            Auto-obrót: {autoRotate ? 'WŁ' : 'WYŁ'}
          </button>
          <button
            type="button"
            onClick={() => setLightStudio((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1 font-mono text-[11px] text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
          >
            {lightStudio ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            {lightStudio ? 'Ciemne studio' : 'Jasne studio'}
          </button>
        </div>
        <div className="flex items-center gap-3 font-mono text-[10px] text-slate-400">
          {triCount !== null && (
            <span className="text-sky-300">
              {triCount.toLocaleString('pl-PL')} trójkątów
            </span>
          )}
          <span className="hidden sm:inline">
            Przeciągnij = obrót • Scroll = zoom • PPM = przesunięcie
          </span>
        </div>
      </div>

      <div className="relative h-[55vh] w-full overflow-hidden rounded-b-xl bg-[#070a10]">
        <div ref={containerRef} className="h-full w-full" />
        {loading && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#070a10]/80 font-mono text-xs text-slate-300">
            Ładowanie modelu 3D ({fileName.split('.').pop()?.toUpperCase()})...
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#070a10]/95 p-6 text-center text-xs text-red-300">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
