
        window.onload = function() {
            const loadingIndicator = document.getElementById('loading-indicator');
            loadingIndicator.style.display = 'block';

            let scene, camera, renderer;
            let planetGroup, planet, ringsParticles;
            let mouseX = 0, mouseY = 0;
            let windowHalfX = window.innerWidth / 2;
            let windowHalfY = window.innerHeight / 2;
            let cameraRadius = 15;
            let clock = new THREE.Clock();

            function init() {
                // Scene setup
                scene = new THREE.Scene();
                scene.background = new THREE.Color(0x0a0a1a);

                // Camera setup
                camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
                camera.position.z = cameraRadius;

                // Renderer setup
                renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
                renderer.setSize(window.innerWidth, window.innerHeight);
                renderer.setPixelRatio(window.devicePixelRatio);
                renderer.shadowMap.enabled = false;
                document.body.appendChild(renderer.domElement);

                // Lighting
                const ambientLight = new THREE.AmbientLight(0xaaaaaa, 0.2);
                scene.add(ambientLight);

                const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
                directionalLight.position.set(20, 10, 20);
                directionalLight.castShadow = false;
                scene.add(directionalLight);

                // Create a group to hold the planet and rings
                planetGroup = new THREE.Object3D();
                scene.add(planetGroup);

                // Planet (Saturn)
                const planetGeometry = new THREE.SphereGeometry(1.5, 64, 64);
                const planetCanvas = document.createElement('canvas');
                planetCanvas.width = 256;
                planetCanvas.height = 128;
                const planetCtx = planetCanvas.getContext('2d');
                const planetGradient = planetCtx.createLinearGradient(0, 0, 0, 128);
                planetGradient.addColorStop(0, '#f2e8d1');
                planetGradient.addColorStop(0.3, '#d8c2a3');
                planetGradient.addColorStop(0.5, '#c09a63');
                planetGradient.addColorStop(0.7, '#d8c2a3');
                planetGradient.addColorStop(1, '#f2e8d1');
                planetCtx.fillStyle = planetGradient;
                planetCtx.fillRect(0, 0, 256, 128);
                const planetTexture = new THREE.CanvasTexture(planetCanvas);
                const planetMaterial = new THREE.MeshPhongMaterial({ map: planetTexture });
                planet = new THREE.Mesh(planetGeometry, planetMaterial);
                planet.receiveShadow = false;
                planetGroup.add(planet);
                
                // Rings (Particle Layer Only)
                const ringsParticlesGeometry = new THREE.BufferGeometry();
                const numParticles = 600000;
                const positions = new Float32Array(numParticles * 3);
                const colors = new Float32Array(numParticles * 3);
                const colorPalette = [
                    new THREE.Color('#ffffff'), new THREE.Color('#f0f0f0'),
                    new THREE.Color('#e8d8c0'), new THREE.Color('#d1c4a1'),
                    new THREE.Color('#c09a63'), new THREE.Color('#a38c70'),
                    new THREE.Color('#ffc88a'), new THREE.Color('#ffb55e')
                ];
                const gaps = [
                    { min: 4.5, max: 4.7 } // Cassini Division
                ];
                let particleIndex = 0;
                for (let i = 0; i < numParticles; i++) {
                    let r, theta;
                    let inGap = true;
                    while (inGap) {
                        r = Math.sqrt(Math.random() * (6.0 ** 2 - 2.2 ** 2) + 2.2 ** 2);
                        inGap = false;
                        for (const gap of gaps) {
                            if (r > gap.min && r < gap.max) {
                                inGap = true;
                                break;
                            }
                        }
                    }
                    theta = Math.random() * Math.PI * 2;
                    positions[particleIndex++] = r * Math.cos(theta);
                    positions[particleIndex++] = (Math.random() - 0.5) * 0.05;
                    positions[particleIndex++] = r * Math.sin(theta);
                    
                    const color = colorPalette[Math.floor(Math.random() * colorPalette.length)];
                    colors[i * 3] = color.r;
                    colors[i * 3 + 1] = color.g;
                    colors[i * 3 + 2] = color.b;
                }
                ringsParticlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                ringsParticlesGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
                const ringsParticleMaterial = new THREE.PointsMaterial({
                    size: 0.02,
                    vertexColors: true,
                    transparent: true,
                    opacity: 0.8,
                    blending: THREE.AdditiveBlending
                });
                ringsParticles = new THREE.Points(ringsParticlesGeometry, ringsParticleMaterial);
                ringsParticles.rotation.x = Math.PI * 0.45;
                planetGroup.add(ringsParticles);

                // Star background
                const starGeometry = new THREE.BufferGeometry();
                const starVertices = [];
                for (let i = 0; i < 20000; i++) {
                    const x = (Math.random() - 0.5) * 2000;
                    const y = (Math.random() - 0.5) * 2000;
                    const z = (Math.random() - 0.5) * 2000;
                    starVertices.push(x, y, z);
                }
                starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
                const starMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.2, transparent: true, opacity: 0.8 });
                const stars = new THREE.Points(starGeometry, starMaterial);
                scene.add(stars);

                // Event Listeners for mouse movement
                document.addEventListener('mousemove', onDocumentMouseMove, false);
                window.addEventListener('resize', onWindowResize, false);
                
                loadingIndicator.style.display = 'none';

                animate();
            }

            function onDocumentMouseMove(event) {
                mouseX = (event.clientX / window.innerWidth) * 2 - 1;
                mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
            }

            function onWindowResize() {
                windowHalfX = window.innerWidth / 2;
                windowHalfY = window.innerHeight / 2;
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            }

            function animate() {
                requestAnimationFrame(animate);

                // Smoothly orbit camera based on mouse position
                const targetTheta = mouseX * Math.PI;
                const targetPhi = mouseY * Math.PI * 0.4;

                const targetX = cameraRadius * Math.cos(targetTheta);
                const targetZ = cameraRadius * Math.sin(targetTheta);
                const targetY = (mouseY * 5);

                // Slower interpolation factor
                camera.position.x += (targetX - camera.position.x) * 0.02;
                camera.position.z += (targetZ - camera.position.z) * 0.02;
                camera.position.y += (targetY - camera.position.y) * 0.02;

                camera.lookAt(scene.position);

                // Rotate the entire planet and rings group around the center
                planetGroup.rotation.y += 0.005;

                // Also rotate the planet and rings on their own axis for added realism
                ringsParticles.rotation.z += 0.0005;
                planet.rotation.y += 0.001;

                renderer.render(scene, camera);
            }

            init();
        }