
// FIX: Import RefObject to resolve 'Cannot find namespace React' error for RefObject types below.
import { useRef, useEffect, RefObject } from 'react';
import * as THREE from 'three';
import { ARButton } from 'three/addons/webxr/ARButton.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';

export const useThree = (
    canvasContainerRef: RefObject<HTMLDivElement>,
    arButtonContainerRef: RefObject<HTMLDivElement>,
    file: File | null,
    onReady: (isReady: boolean) => void,
    onError: (error: string) => void
) => {
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const modelRef = useRef<THREE.Mesh | null>(null);
    // FIX: Prefix XRHitTestSource with 'THREE.' to resolve 'Cannot find name' error.
    const hitTestSourceRef = useRef<THREE.XRHitTestSource | null>(null);
    const hitTestSourceRequestedRef = useRef(false);
    const reticleRef = useRef<THREE.Mesh | null>(null);

    useEffect(() => {
        if (!canvasContainerRef.current || !arButtonContainerRef.current) return;

        const container = canvasContainerRef.current;
        const arButtonContainer = arButtonContainerRef.current;

        // Scene
        const scene = new THREE.Scene();
        sceneRef.current = scene;

        // Camera
        const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.01, 20);

        // Lights
        const ambientLight = new THREE.HemisphereLight(0xffffff, 0xbbbbff, 3);
        scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
        directionalLight.position.set(0.5, 1, 0.2).normalize();
        scene.add(directionalLight);
        
        // Renderer
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.xr.enabled = true;
        container.appendChild(renderer.domElement);
        rendererRef.current = renderer;

        // AR Button
        const arButton = ARButton.createButton(renderer, {
            requiredFeatures: ['hit-test']
        });
        arButton.id = "ar-button";
        arButton.style.backgroundColor = '#0891b2';
        arButton.style.color = 'white';
        arButton.style.padding = '12px 24px';
        arButton.style.borderRadius = '9999px';
        arButton.style.border = 'none';
        arButton.style.fontWeight = 'bold';
        arButton.style.cursor = 'pointer';
        arButton.style.transition = 'transform 0.2s, opacity 0.2s';
        arButtonContainer.appendChild(arButton);
        onReady(true);

        // Reticle
        const reticle = new THREE.Mesh(
            new THREE.RingGeometry(0.05, 0.07, 32).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0x0891b2 })
        );
        reticle.matrixAutoUpdate = false;
        reticle.visible = false;
        scene.add(reticle);
        reticleRef.current = reticle;

        // Controller
        const controller = renderer.xr.getController(0);
        controller.addEventListener('select', () => {
             if (reticle.visible && modelRef.current) {
                const model = modelRef.current;
                model.position.setFromMatrixPosition(reticle.matrix);
                model.visible = true;
            }
        });
        scene.add(controller);


        // FIX: Prefix XRFrame with 'THREE.' to resolve 'Cannot find name' error.
        const animate = (timestamp: number, frame: THREE.XRFrame | undefined) => {
            if (frame) {
                const referenceSpace = renderer.xr.getReferenceSpace();
                const session = renderer.xr.getSession();

                if (session && referenceSpace) {
                    if (hitTestSourceRequestedRef.current === false) {
                        session.requestReferenceSpace('viewer').then((viewerSpace) => {
                            session.requestHitTestSource?.({ space: viewerSpace })?.then((source) => {
                                hitTestSourceRef.current = source;
                            });
                        });
                        session.addEventListener('end', () => {
                            hitTestSourceRequestedRef.current = false;
                            hitTestSourceRef.current = null;
                        });
                        hitTestSourceRequestedRef.current = true;
                    }

                    if (hitTestSourceRef.current) {
                        const hitTestResults = frame.getHitTestResults(hitTestSourceRef.current);
                        if (hitTestResults.length > 0) {
                            const hit = hitTestResults[0];
                            const pose = hit.getPose(referenceSpace);
                            if (pose) {
                                reticle.visible = true;
                                reticle.matrix.fromArray(pose.transform.matrix);
                            }
                        } else {
                            reticle.visible = false;
                        }
                    }
                }
            }
            renderer.render(scene, camera);
        };
        
        renderer.setAnimationLoop(animate);
        
        const onWindowResize = () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        };

        window.addEventListener('resize', onWindowResize);

        return () => {
            window.removeEventListener('resize', onWindowResize);
            arButton.remove();
            renderer.dispose();
            container.removeChild(renderer.domElement);
            rendererRef.current = null;
            sceneRef.current = null;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!file || !sceneRef.current) {
            if (modelRef.current) {
                 modelRef.current.visible = false;
            }
            return;
        };

        const scene = sceneRef.current;

        // Remove old model
        if (modelRef.current) {
            scene.remove(modelRef.current);
            modelRef.current.geometry.dispose();
            if (Array.isArray(modelRef.current.material)) {
                modelRef.current.material.forEach(m => m.dispose());
            } else {
                modelRef.current.material.dispose();
            }
        }
        
        const loader = new STLLoader();
        const reader = new FileReader();

        reader.onload = (event) => {
            try {
                const contents = event.target?.result;
                if (!contents) throw new Error("File content is empty.");

                const geometry = loader.parse(contents as ArrayBuffer);
                geometry.center();

                const material = new THREE.MeshStandardMaterial({
                    color: 0x0891b2, 
                    metalness: 0.1, 
                    roughness: 0.5 
                });
                
                const model = new THREE.Mesh(geometry, material);

                const box = new THREE.Box3().setFromObject(model);
                const size = new THREE.Vector3();
                box.getSize(size);
                const scale = 0.2 / Math.max(size.x, size.y, size.z);
                model.scale.set(scale, scale, scale);

                model.visible = false;
                
                scene.add(model);
                modelRef.current = model;

            } catch (error) {
                console.error("Failed to load STL file:", error);
                onError("Failed to parse STL file. It might be corrupted or in an unsupported format.");
            }
        };

        reader.onerror = () => {
             onError("Failed to read the file.");
        }

        reader.readAsArrayBuffer(file);

    }, [file, onError]);
};