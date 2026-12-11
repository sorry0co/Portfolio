/* =========================================================
   SCULPTURE — Three.js liquid-metal 3D sculpture
   Morphing, rotating, flowing with lime-green accents
   ========================================================= */
(function () {
  'use strict';

  var container = document.getElementById('sculpture-container');
  if (!container || typeof THREE === 'undefined') return;

  /* ---------- Config ---------- */
  var CONFIG = {
    morphSpeed: 0.15,
    rotationSpeed: 0.08,
    floatSpeed: 0.12,
    particleCount: 400,
    particleSize: 1.8,
    interactionStrength: 0.6,
    maxTilt: 0.35,
    acid: new THREE.Color(0xccff00),
    darkMetal: new THREE.Color(0x0d0d12),
    midMetal: new THREE.Color(0x1a1a22),
    brightMetal: new THREE.Color(0x3a3a4a),
  };

  /* ---------- State ---------- */
  var scene, camera, renderer, composer;
  var sculptureGroup, mainMesh, wireMesh, particleSystem;
  var morphTargets = [];
  var clock = new THREE.Clock();
  var mouse = new THREE.Vector2(0, 0);
  var targetMouse = new THREE.Vector2(0, 0);
  var isVisible = false;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dpr = Math.min(window.devicePixelRatio, 1.5);
  var width = 0, height = 0;
  var animationId = null;

  /* ---------- Init ---------- */
  function init() {
    // Scene
    scene = new THREE.Scene();
    scene.background = null;

    // Camera
    width = container.clientWidth;
    height = container.clientHeight;
    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 3.8);

    // Renderer
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // Sculpture group
    sculptureGroup = new THREE.Group();
    scene.add(sculptureGroup);

    // Create sculpture
    createSculpture();
    createParticles();
    addLights();

    // Post-processing (subtle bloom)
    setupPostProcessing();

    // Events
    window.addEventListener('resize', onResize);
    container.addEventListener('mousemove', onMouseMove);
    container.addEventListener('mouseleave', onMouseLeave);
    container.addEventListener('touchmove', onTouchMove, { passive: true });
    container.addEventListener('touchend', onMouseLeave);

    // IntersectionObserver to pause when not visible
    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        isVisible = entry.isIntersecting;
      });
    }, { threshold: 0.1, rootMargin: '100px' });
    observer.observe(container);

    // Start render loop
    animate();
  }

  /* ---------- Create main sculpture mesh ---------- */
  function createSculpture() {
    // Base geometry - start with icosahedron, will morph
    var baseGeo = new THREE.IcosahedronGeometry(1.15, 12);
    var detailGeo = new THREE.IcosahedronGeometry(1.15, 8);

    // Create multiple morph targets
    var positions = baseGeo.attributes.position.array;
    var morphCount = 6;

    for (var m = 0; m < morphCount; m++) {
      var morphGeo = baseGeo.clone();
      var morphPos = morphGeo.attributes.position.array;

      for (var i = 0; i < positions.length; i += 3) {
        var x = positions[i];
        var y = positions[i + 1];
        var z = positions[i + 2];

        var len = Math.sqrt(x * x + y * y + z * z);
        var nx = x / len;
        var ny = y / len;
        var nz = z / len;

        // Different noise functions for each morph target
        var noise1 = simplex3D(nx * 1.5 + m * 2.3, ny * 1.5, nz * 1.5 + m * 1.7);
        var noise2 = simplex3D(nx * 2.1 + m * 3.1, ny * 2.1, nz * 2.1 + m * 2.9);
        var noise3 = simplex3D(nx * 0.8 + m * 1.1, ny * 0.8, nz * 0.8 + m * 0.9);

        var displacement = (noise1 * 0.35 + noise2 * 0.2 + noise3 * 0.15) * 0.45;
        var newLen = len + displacement;

        morphPos[i] = nx * newLen;
        morphPos[i + 1] = ny * newLen;
        morphPos[i + 2] = nz * newLen;
      }

      morphGeo.computeVertexNormals();
      morphTargets.push(morphGeo);
    }

    // Main geometry with morph targets
    var mainGeo = baseGeo.clone();
    mainGeo.morphAttributes.position = [];
    for (var t = 0; t < morphTargets.length; t++) {
      mainGeo.morphAttributes.position.push(morphTargets[t].attributes.position);
    }
    mainGeo.morphTargetsRelative = false;

    // Material - liquid metal with physical properties
    var material = new THREE.MeshPhysicalMaterial({
      color: CONFIG.darkMetal,
      metalness: 0.98,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      sheen: 0.5,
      sheenColor: CONFIG.acid,
      sheenRoughness: 0.2,
      transmission: 0.05,
      thickness: 0.3,
      ior: 2.3,
      envMapIntensity: 1.2,
      reflectivity: 1.0,
      side: THREE.DoubleSide,
    });

    // Emissive for lime-green accents
    material.emissive = new THREE.Color(0x000000);
    material.emissiveIntensity = 0;
    material.emissiveMap = null;

    mainMesh = new THREE.Mesh(mainGeo, material);
    mainMesh.castShadow = true;
    mainMesh.receiveShadow = true;
    sculptureGroup.add(mainMesh);

    // Wireframe overlay
    var wireGeo = new THREE.WireframeGeometry(mainGeo);
    var wireMat = new THREE.LineBasicMaterial({
      color: CONFIG.acid,
      transparent: true,
      opacity: 0.15,
      linewidth: 1,
    });
    wireMesh = new THREE.LineSegments(wireGeo, wireMat);
    wireMesh.renderOrder = 1;
    sculptureGroup.add(wireMesh);

    // Inner glow mesh
    var innerGeo = new THREE.IcosahedronGeometry(1.05, 8);
    var innerMat = new THREE.MeshBasicMaterial({
      color: CONFIG.acid,
      transparent: true,
      opacity: 0.04,
      side: THREE.BackSide,
      depthWrite: false,
    });
    var innerMesh = new THREE.Mesh(innerGeo, innerMat);
    sculptureGroup.add(innerMesh);

    // Store reference for animation
    sculptureGroup.userData = {
      mainMesh: mainMesh,
      wireMesh: wireMesh,
      innerMesh: innerMesh,
      morphProgress: 0,
      currentMorph: 0,
      nextMorph: 1,
    };
  }

  /* ---------- Create floating particles ---------- */
  function createParticles() {
    var geo = new THREE.BufferGeometry();
    var count = CONFIG.particleCount;

    var positions = new Float32Array(count * 3);
    var sizes = new Float32Array(count);
    var alphas = new Float32Array(count);
    var speeds = new Float32Array(count);
    var offsets = new Float32Array(count * 3);
    var colors = new Float32Array(count * 3);

    for (var i = 0; i < count; i++) {
      var radius = 1.4 + Math.random() * 1.8;
      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      sizes[i] = CONFIG.particleSize * (0.3 + Math.random() * 0.7);
      alphas[i] = 0.15 + Math.random() * 0.35;
      speeds[i] = 0.08 + Math.random() * 0.22;

      offsets[i * 3] = Math.random() * Math.PI * 2;
      offsets[i * 3 + 1] = Math.random() * Math.PI * 2;
      offsets[i * 3 + 2] = Math.random() * Math.PI * 2;

      // Mix between metal and acid
      var mix = Math.random();
      colors[i * 3] = THREE.MathUtils.lerp(CONFIG.midMetal.r, CONFIG.acid.r, mix);
      colors[i * 3 + 1] = THREE.MathUtils.lerp(CONFIG.midMetal.g, CONFIG.acid.g, mix);
      colors[i * 3 + 2] = THREE.MathUtils.lerp(CONFIG.midMetal.b, CONFIG.acid.b, mix);
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute('speed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('offset', new THREE.BufferAttribute(offsets, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    var particleMat = new THREE.PointsMaterial({
      size: 1,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    particleSystem = new THREE.Points(geo, particleMat);
    particleSystem.renderOrder = 2;
    sculptureGroup.add(particleSystem);
  }

  /* ---------- Lights ---------- */
  function addLights() {
    // Key light - warm rim
    var keyLight = new THREE.DirectionalLight(0xfff5e6, 1.8);
    keyLight.position.set(2, 3, 2);
    scene.add(keyLight);

    // Fill light - cool
    var fillLight = new THREE.DirectionalLight(0x88aaff, 0.9);
    fillLight.position.set(-3, 1, -2);
    scene.add(fillLight);

    // Accent light - lime green
    var accentLight = new THREE.DirectionalLight(CONFIG.acid, 0.6);
    accentLight.position.set(0, -2, 3);
    scene.add(accentLight);

    // Ambient
    var ambient = new THREE.AmbientLight(0x222233, 0.5);
    scene.add(ambient);

    // Point light for subtle specular
    var pointLight = new THREE.PointLight(0xffffff, 0.4, 10);
    pointLight.position.set(1.5, 1.5, 1.5);
    scene.add(pointLight);

    sculptureGroup.userData.lights = { keyLight, fillLight, accentLight, pointLight };
  }

  /* ---------- Post-processing (subtle bloom) ---------- */
  function setupPostProcessing() {
    if (reducedMotion) return;

    try {
      // Skip if no post-processing available
      if (typeof THREE.EffectComposer === 'undefined') return;

      composer = new THREE.EffectComposer(renderer);
      composer.addPass(new THREE.RenderPass(scene, camera));

      var bloomPass = new THREE.UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.25,  // strength
        0.6,   // radius
        0.3    // threshold
      );
      composer.addPass(bloomPass);
      sculptureGroup.userData.bloomPass = bloomPass;
    } catch (e) {
      composer = null;
    }
  }

  /* ---------- Animation ---------- */
  function animate() {
    animationId = requestAnimationFrame(animate);

    if (!isVisible) return;

    var delta = clock.getDelta();
    var elapsed = clock.getElapsedTime();

    if (reducedMotion) {
      // Minimal animation for reduced motion
      sculptureGroup.rotation.y += 0.002;
      render();
      return;
    }

    // Smooth mouse follow
    mouse.x += (targetMouse.x - mouse.x) * 0.08;
    mouse.y += (targetMouse.y - mouse.y) * 0.08;

    // Morph animation
    var ud = sculptureGroup.userData;
    ud.morphProgress += delta * CONFIG.morphSpeed;

    if (ud.morphProgress >= 1) {
      ud.morphProgress = 0;
      ud.currentMorph = ud.nextMorph;
      ud.nextMorph = (ud.nextMorph + 1) % morphTargets.length;
    }

    // Apply morph
    if (mainMesh && mainMesh.morphTargetInfluences) {
      mainMesh.morphTargetInfluences[ud.currentMorph] = 1 - ud.morphProgress;
      mainMesh.morphTargetInfluences[ud.nextMorph] = ud.morphProgress;
    }

    // Continuous rotation with mouse influence
    var baseRotY = elapsed * CONFIG.rotationSpeed * 0.3;
    var baseRotX = Math.sin(elapsed * 0.07) * 0.15;
    var baseRotZ = Math.cos(elapsed * 0.05) * 0.08;

    sculptureGroup.rotation.y = baseRotY + mouse.x * CONFIG.maxTilt * CONFIG.interactionStrength;
    sculptureGroup.rotation.x = baseRotX - mouse.y * CONFIG.maxTilt * CONFIG.interactionStrength;
    sculptureGroup.rotation.z = baseRotZ + mouse.x * 0.05;

    // Float animation
    sculptureGroup.position.y = Math.sin(elapsed * CONFIG.floatSpeed) * 0.08;

    // Wireframe counter-rotation
    if (wireMesh) {
      wireMesh.rotation.y = -sculptureGroup.rotation.y * 0.5;
      wireMesh.rotation.x = sculptureGroup.rotation.x * 0.3;
    }

    // Inner mesh pulse
    if (ud.innerMesh) {
      var pulse = 1 + Math.sin(elapsed * 2.5) * 0.02;
      ud.innerMesh.scale.setScalar(pulse);
    }

    // Particle animation
    animateParticles(delta, elapsed);

    // Subtle light animation
    var lights = ud.lights;
    if (lights) {
      lights.keyLight.intensity = 1.8 + Math.sin(elapsed * 0.8) * 0.15;
      lights.accentLight.intensity = 0.6 + Math.sin(elapsed * 1.3 + 2) * 0.2;
      lights.pointLight.position.x = Math.sin(elapsed * 0.6) * 1.5;
      lights.pointLight.position.z = Math.cos(elapsed * 0.6) * 1.5;
    }

    // Emissive pulse on main mesh
    var emissiveIntensity = 0.08 + Math.sin(elapsed * 1.7) * 0.04;
    if (mainMesh.material.emissive) {
      mainMesh.material.emissive.set(CONFIG.acid);
      mainMesh.material.emissiveIntensity = emissiveIntensity;
    }

    render();
  }

  function animateParticles(delta, elapsed) {
    if (!particleSystem) return;

    var pos = particleSystem.geometry.attributes.position.array;
    var speeds = particleSystem.geometry.attributes.speed.array;
    var offsets = particleSystem.geometry.attributes.offset.array;
    var sizes = particleSystem.geometry.attributes.size.array;
    var alphas = particleSystem.geometry.attributes.alpha.array;
    var count = CONFIG.particleCount;

    for (var i = 0; i < count; i++) {
      var speed = speeds[i];
      var ox = offsets[i * 3];
      var oy = offsets[i * 3 + 1];
      var oz = offsets[i * 3 + 2];

      // Orbital motion with noise
      pos[i * 3] += Math.sin(elapsed * speed + ox) * 0.003;
      pos[i * 3 + 1] += Math.cos(elapsed * speed * 0.7 + oy) * 0.003;
      pos[i * 3 + 2] += Math.sin(elapsed * speed * 0.5 + oz) * 0.002;

      // Keep particles in a shell
      var dx = pos[i * 3];
      var dy = pos[i * 3 + 1];
      var dz = pos[i * 3 + 2];
      var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (dist > 3.5) {
        var factor = 3.5 / dist;
        pos[i * 3] *= factor;
        pos[i * 3 + 1] *= factor;
        pos[i * 3 + 2] *= factor;
      } else if (dist < 1.2) {
        var factor = 1.2 / dist;
        pos[i * 3] *= factor;
        pos[i * 3 + 1] *= factor;
        pos[i * 3 + 2] *= factor;
      }

      // Pulse alpha
      var pulseAlpha = alphas[i] * (0.7 + 0.3 * Math.sin(elapsed * speeds[i] * 3 + offsets[i * 3]));
      particleSystem.geometry.attributes.alpha.array[i] = pulseAlpha;
    }

    particleSystem.geometry.attributes.position.needsUpdate = true;
    particleSystem.geometry.attributes.alpha.needsUpdate = true;

    // Slow particle system rotation
    particleSystem.rotation.y += delta * 0.02;
    particleSystem.rotation.x += delta * 0.01;
  }

  function render() {
    if (composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  /* ---------- Event handlers ---------- */
  function onMouseMove(e) {
    var rect = container.getBoundingClientRect();
    targetMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    targetMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function onTouchMove(e) {
    if (e.touches.length > 0) {
      var rect = container.getBoundingClientRect();
      targetMouse.x = ((e.touches[0].clientX - rect.left) / rect.width) * 2 - 1;
      targetMouse.y = -((e.touches[0].clientY - rect.top) / rect.height) * 2 + 1;
    }
  }

  function onMouseLeave() {
    targetMouse.set(0, 0);
  }

  function onResize() {
    width = container.clientWidth;
    height = container.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);

    if (composer) {
      composer.setSize(width, height);
    }
  }

  /* ---------- Simple 3D Simplex noise ---------- */
  var SIMPLEX_GRAD3 = new Float32Array([
    1,1,0, -1,1,0, 1,-1,0, -1,-1,0,
    1,0,1, -1,0,1, 1,0,-1, -1,0,-1,
    0,1,1, 0,-1,1, 0,1,-1, 0,-1,-1
  ]);

  var SIMPLEX_PERM = new Uint8Array(512);
  var p = [151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,182,189,28,42,223,183,170,213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,184,84,204,176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,128,195,78,66,215,61,156,180];
  for (var i = 0; i < 512; i++) SIMPLEX_PERM[i] = p[i & 255];

  function simplex3D(xin, yin, zin) {
    var n0, n1, n2, n3;
    var F3 = 1/3;
    var s = (xin + yin + zin) * F3;
    var i = Math.floor(xin + s);
    var j = Math.floor(yin + s);
    var k = Math.floor(zin + s);
    var G3 = 1/6;
    var t = (i + j + k) * G3;
    var X0 = i - t;
    var Y0 = j - t;
    var Z0 = k - t;
    var x0 = xin - X0;
    var y0 = yin - Y0;
    var z0 = zin - Z0;

    var i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
      if (y0 >= z0) { i1=1; j1=0; k1=0; i2=1; j2=1; k2=0; }
      else if (x0 >= z0) { i1=1; j1=0; k1=0; i2=1; j2=0; k2=1; }
      else { i1=0; j1=0; k1=1; i2=1; j2=0; k2=1; }
    } else {
      if (y0 < z0) { i1=0; j1=0; k1=1; i2=0; j2=1; k2=1; }
      else if (x0 < z0) { i1=0; j1=1; k1=0; i2=0; j2=1; k2=1; }
      else { i1=0; j1=1; k1=0; i2=1; j2=1; k2=0; }
    }

    var x1 = x0 - i1 + G3;
    var y1 = y0 - j1 + G3;
    var z1 = z0 - k1 + G3;
    var x2 = x0 - i2 + 2*G3;
    var y2 = y0 - j2 + 2*G3;
    var z2 = z0 - k2 + 2*G3;
    var x3 = x0 - 1 + 3*G3;
    var y3 = y0 - 1 + 3*G3;
    var z3 = z0 - 1 + 3*G3;

    i &= 255; j &= 255; k &= 255;
    var gi0 = SIMPLEX_PERM[i + SIMPLEX_PERM[j + SIMPLEX_PERM[k]]] % 12;
    var gi1 = SIMPLEX_PERM[i+i1 + SIMPLEX_PERM[j+j1 + SIMPLEX_PERM[k+k1]]] % 12;
    var gi2 = SIMPLEX_PERM[i+i2 + SIMPLEX_PERM[j+j2 + SIMPLEX_PERM[k+k2]]] % 12;
    var gi3 = SIMPLEX_PERM[i+1 + SIMPLEX_PERM[j+1 + SIMPLEX_PERM[k+1]]] % 12;

    var t0 = 0.6 - x0*x0 - y0*y0 - z0*z0;
    if (t0 < 0) n0 = 0;
    else { t0 *= t0; n0 = t0 * t0 * (SIMPLEX_GRAD3[gi0*3]*x0 + SIMPLEX_GRAD3[gi0*3+1]*y0 + SIMPLEX_GRAD3[gi0*3+2]*z0); }

    var t1 = 0.6 - x1*x1 - y1*y1 - z1*z1;
    if (t1 < 0) n1 = 0;
    else { t1 *= t1; n1 = t1 * t1 * (SIMPLEX_GRAD3[gi1*3]*x1 + SIMPLEX_GRAD3[gi1*3+1]*y1 + SIMPLEX_GRAD3[gi1*3+2]*z1); }

    var t2 = 0.6 - x2*x2 - y2*y2 - z2*z2;
    if (t2 < 0) n2 = 0;
    else { t2 *= t2; n2 = t2 * t2 * (SIMPLEX_GRAD3[gi2*3]*x2 + SIMPLEX_GRAD3[gi2*3+1]*y2 + SIMPLEX_GRAD3[gi2*3+2]*z2); }

    var t3 = 0.6 - x3*x3 - y3*y3 - z3*z3;
    if (t3 < 0) n3 = 0;
    else { t3 *= t3; n3 = t3 * t3 * (SIMPLEX_GRAD3[gi3*3]*x3 + SIMPLEX_GRAD3[gi3*3+1]*y3 + SIMPLEX_GRAD3[gi3*3+2]*z3); }

    return 32 * (n0 + n1 + n2 + n3);
  }

  /* ---------- Init on load ---------- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();