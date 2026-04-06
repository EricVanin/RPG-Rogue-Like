import * as THREE from "three";
import warriorIdleUrl from "../../../assets/units/warrior/warrior-idle.png";
import { tileKey, type GridPosition } from "../../shared/utils/grid";
import type { CombatRenderState } from "../adapters/combatToRenderState";

type TileMesh = THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>;

type UnitVisual = {
  group: THREE.Group;
  activeRing: THREE.Mesh<THREE.TorusGeometry, THREE.MeshStandardMaterial>;
  hitbox: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>;
};

export type ProjectedPoint = {
  x: number;
  y: number;
  visible: boolean;
};

function createTileMaterial(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.95,
    metalness: 0.05,
  });
}

type ArenaTheme = {
  background: string;
  floor: string;
  tileEven: string;
  tileOdd: string;
  accent: string;
};

let warriorSpriteTexture: THREE.Texture | null = null;

function getWarriorSpriteTexture(): THREE.Texture {
  if (warriorSpriteTexture) {
    return warriorSpriteTexture;
  }

  warriorSpriteTexture = new THREE.TextureLoader().load(warriorIdleUrl);
  warriorSpriteTexture.colorSpace = THREE.SRGBColorSpace;
  warriorSpriteTexture.minFilter = THREE.LinearFilter;
  warriorSpriteTexture.magFilter = THREE.LinearFilter;

  return warriorSpriteTexture;
}

function getArenaTheme(arenaId: string): ArenaTheme {
  if (arenaId === "ember-court") {
    return {
      background: "#1a1210",
      floor: "#2b1b16",
      tileEven: "#4a3026",
      tileOdd: "#3b241d",
      accent: "#ff9a5f",
    };
  }

  return {
    background: "#120f14",
    floor: "#1c1720",
    tileEven: "#312734",
    tileOdd: "#281f2b",
    accent: "#ffbb66",
  };
}

export class ThreeArenaView {
  private scene = new THREE.Scene();

  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);

  private renderer = new THREE.WebGLRenderer({ antialias: true });

  private raycaster = new THREE.Raycaster();

  private pointer = new THREE.Vector2();

  private tileMeshes = new Map<string, TileMesh>();

  private unitVisuals = new Map<string, UnitVisual>();

  private unitTileMap = new Map<string, string>();

  private tileGroup = new THREE.Group();

  private unitGroup = new THREE.Group();

  private animationFrameId = 0;

  private readonly tileSize = 1;

  private floorMesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>;

  private currentArenaId = "stone-arena";

  constructor(
    private container: HTMLElement,
    private onTileSelected: (position: GridPosition) => void,
  ) {
    this.scene.background = new THREE.Color("#120f14");
    this.camera.position.set(-7.9, 6.7, 9.6);
    this.camera.lookAt(0.4, 0, 0.2);

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.container.appendChild(this.renderer.domElement);

    this.scene.add(this.tileGroup);
    this.scene.add(this.unitGroup);
    this.scene.add(new THREE.AmbientLight("#ffffff", 1.1));

    const keyLight = new THREE.DirectionalLight("#ffe6bf", 2.8);
    keyLight.position.set(6, 12, 3);
    keyLight.castShadow = true;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#7aa4ff", 1.2);
    rimLight.position.set(-5, 7, -5);
    this.scene.add(rimLight);

    this.floorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 0.35, 10.5),
      new THREE.MeshStandardMaterial({
        color: "#1c1720",
        roughness: 1,
        metalness: 0,
      }),
    );
    this.floorMesh.position.set(0, -0.25, 0);
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    this.renderer.domElement.addEventListener("pointerdown", this.handlePointerDown);
    window.addEventListener("resize", this.handleResize);
    this.handleResize();
    this.animate();
  }

  update(renderState: CombatRenderState): void {
    this.syncArenaTheme(renderState.arenaId);
    this.syncTiles(renderState);
    this.syncUnits(renderState);
  }

  projectGridPosition(position: GridPosition, worldY = 0.08): ProjectedPoint {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    if (width <= 0 || height <= 0) {
      return { x: 0, y: 0, visible: false };
    }

    const projected = this.gridToWorld(position).setY(worldY).project(this.camera);
    return {
      x: (projected.x * 0.5 + 0.5) * width,
      y: (-projected.y * 0.5 + 0.5) * height,
      visible: projected.z >= -1 && projected.z <= 1,
    };
  }

  dispose(): void {
    cancelAnimationFrame(this.animationFrameId);
    this.renderer.domElement.removeEventListener("pointerdown", this.handlePointerDown);
    window.removeEventListener("resize", this.handleResize);
    this.renderer.dispose();
  }

  private handleResize = (): void => {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handlePointerDown = (event: PointerEvent): void => {
    const bounds = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    this.pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hitboxes = [...this.unitVisuals.values()].map((visual) => visual.hitbox);
    const unitHits = this.raycaster.intersectObjects(hitboxes, false);

    if (unitHits[0]) {
      const unitId = unitHits[0].object.userData.unitId as string | undefined;
      const tileKeyForUnit = unitId ? this.unitTileMap.get(unitId) : undefined;

      if (tileKeyForUnit) {
        const [x, y] = tileKeyForUnit.split(",").map(Number);
        this.onTileSelected({ x, y });
        return;
      }
    }

    const tileHits = this.raycaster.intersectObjects([...this.tileMeshes.values()], false);
    if (tileHits[0]) {
      const hitKey = tileHits[0].object.userData.tileKey as string | undefined;
      if (!hitKey) {
        return;
      }

      const [x, y] = hitKey.split(",").map(Number);
      this.onTileSelected({ x, y });
    }
  };

  private animate = (): void => {
    const elapsed = performance.now() * 0.001;

    for (const visual of this.unitVisuals.values()) {
      visual.activeRing.visible = Boolean(visual.activeRing.userData.isActive);
      if (visual.activeRing.visible) {
        const pulse = 1 + Math.sin(elapsed * 4) * 0.08;
        visual.activeRing.scale.setScalar(pulse);
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.animationFrameId = requestAnimationFrame(this.animate);
  };

  private syncTiles(renderState: CombatRenderState): void {
    const theme = getArenaTheme(renderState.arenaId);

    if (this.tileMeshes.size === 0) {
      for (const tile of renderState.tiles) {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.92, 0.16, 0.92),
          createTileMaterial((tile.position.x + tile.position.y) % 2 === 0 ? theme.tileEven : theme.tileOdd),
        );
        mesh.position.copy(this.gridToWorld(tile.position));
        mesh.position.y = 0;
        mesh.receiveShadow = true;
        mesh.userData.tileKey = tile.key;
        this.tileMeshes.set(tile.key, mesh);
        this.tileGroup.add(mesh);
      }
    }

    for (const tile of renderState.tiles) {
      const mesh = this.tileMeshes.get(tile.key);
      if (!mesh) {
        continue;
      }

      let color = (tile.position.x + tile.position.y) % 2 === 0 ? theme.tileEven : theme.tileOdd;
      let emissive = "#000000";

      if (tile.highlight === "active") {
        color = "#5c4f41";
        emissive = theme.accent;
      } else if (tile.highlight === "move") {
        color = "#29493d";
        emissive = "#3bc47f";
      } else if (tile.highlight === "target") {
        color = "#5a2731";
        emissive = "#f2607e";
      }

      mesh.material.color.set(color);
      mesh.material.emissive.set(emissive);
    }
  }

  private syncArenaTheme(arenaId: string): void {
    if (this.currentArenaId === arenaId) {
      return;
    }

    const theme = getArenaTheme(arenaId);
    this.currentArenaId = arenaId;
    this.scene.background = new THREE.Color(theme.background);
    this.floorMesh.material.color.set(theme.floor);
  }

  private syncUnits(renderState: CombatRenderState): void {
    const livingUnitIds = new Set(renderState.units.map((unit) => unit.id));

    for (const [unitId, visual] of this.unitVisuals.entries()) {
      if (!livingUnitIds.has(unitId)) {
        this.unitGroup.remove(visual.group);
        this.disposeVisual(visual.group);
        this.unitVisuals.delete(unitId);
        this.unitTileMap.delete(unitId);
      }
    }

    for (const unit of renderState.units) {
      let visual = this.unitVisuals.get(unit.id);

      if (!visual) {
        visual = this.createUnitVisual(unit.definitionId);
        visual.hitbox.userData.unitId = unit.id;
        this.unitVisuals.set(unit.id, visual);
        this.unitGroup.add(visual.group);
      }

      const worldPosition = this.gridToWorld(unit.position);
      visual.group.position.set(worldPosition.x, 0.1, worldPosition.z);
      visual.activeRing.userData.isActive = unit.isActive;
      visual.activeRing.material.color.set(unit.team === "player" ? "#ffce6f" : "#ff7386");
      this.unitTileMap.set(unit.id, tileKey(unit.position));
    }
  }

  private createUnitVisual(definitionId: string): UnitVisual {
    if (definitionId === "warrior") {
      return this.createWarriorVisual();
    }

    if (definitionId === "cult-archer") {
      return this.createCultArcherVisual();
    }

    if (definitionId === "bone-acolyte") {
      return this.createBoneAcolyteVisual();
    }

    if (definitionId === "iron-warden") {
      return this.createIronWardenVisual();
    }

    if (definitionId === "fallen-captain") {
      return this.createFallenCaptainVisual();
    }

    return this.createRaiderVisual();
  }

  private createWarriorVisual(): UnitVisual {
    const group = new THREE.Group();
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getWarriorSpriteTexture(),
        transparent: true,
        alphaTest: 0.08,
        depthWrite: false,
      }),
    );
    sprite.center.set(0.5, 0.08);
    sprite.scale.set(1.45, 1.55, 1);
    sprite.position.set(0.02, 0.02, 0.06);
    group.add(sprite);

    return this.attachSharedUnitBits(group);
  }

  private createRaiderVisual(): UnitVisual {
    const group = new THREE.Group();

    const bodyMaterial = new THREE.MeshStandardMaterial({ color: "#8a3f45", roughness: 0.92, metalness: 0.08 });
    const hoodMaterial = new THREE.MeshStandardMaterial({ color: "#5f2a30", roughness: 0.98, metalness: 0.02 });
    const weaponMaterial = new THREE.MeshStandardMaterial({ color: "#5b4f4a", roughness: 0.9, metalness: 0.08 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.52, 5), bodyMaterial);
    body.position.y = 0.32;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), hoodMaterial);
    head.position.y = 0.68;
    head.castShadow = true;
    group.add(head);

    const axe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.16), weaponMaterial);
    axe.position.set(0.24, 0.42, 0);
    axe.rotation.z = -0.45;
    group.add(axe);

    return this.attachSharedUnitBits(group);
  }

  private createCultArcherVisual(): UnitVisual {
    const group = new THREE.Group();

    const bodyMaterial = new THREE.MeshStandardMaterial({ color: "#315f47", roughness: 0.94, metalness: 0.05 });
    const hoodMaterial = new THREE.MeshStandardMaterial({ color: "#1f3a2b", roughness: 0.98, metalness: 0.02 });
    const bowMaterial = new THREE.MeshStandardMaterial({ color: "#8d7058", roughness: 0.94, metalness: 0.04 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.5, 6), bodyMaterial);
    body.position.y = 0.32;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), hoodMaterial);
    head.position.y = 0.67;
    head.castShadow = true;
    group.add(head);

    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 8, 18, Math.PI), bowMaterial);
    bow.rotation.z = Math.PI / 2;
    bow.position.set(0.28, 0.42, 0);
    group.add(bow);

    return this.attachSharedUnitBits(group);
  }

  private createBoneAcolyteVisual(): UnitVisual {
    const group = new THREE.Group();

    const robeMaterial = new THREE.MeshStandardMaterial({ color: "#4d4468", roughness: 0.96, metalness: 0.03 });
    const maskMaterial = new THREE.MeshStandardMaterial({ color: "#c9c4d8", roughness: 0.78, metalness: 0.12 });
    const orbMaterial = new THREE.MeshStandardMaterial({ color: "#6ba0ff", emissive: "#25427a", roughness: 0.3, metalness: 0.1 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.56, 6), robeMaterial);
    body.position.y = 0.32;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), maskMaterial);
    head.position.y = 0.69;
    head.castShadow = true;
    group.add(head);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), orbMaterial);
    orb.position.set(0.24, 0.48, 0);
    group.add(orb);

    return this.attachSharedUnitBits(group);
  }

  private createIronWardenVisual(): UnitVisual {
    const group = new THREE.Group();

    const armorMaterial = new THREE.MeshStandardMaterial({ color: "#8f8f98", roughness: 0.64, metalness: 0.45 });
    const trimMaterial = new THREE.MeshStandardMaterial({ color: "#b76f34", roughness: 0.78, metalness: 0.22 });
    const weaponMaterial = new THREE.MeshStandardMaterial({ color: "#5d4d47", roughness: 0.88, metalness: 0.08 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.44), armorMaterial);
    body.position.y = 0.4;
    body.castShadow = true;
    group.add(body);

    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.38), armorMaterial);
    helmet.position.y = 0.82;
    helmet.castShadow = true;
    group.add(helmet);

    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.48), trimMaterial);
    shield.position.set(-0.38, 0.46, 0);
    shield.castShadow = true;
    group.add(shield);

    const mace = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 0.14), weaponMaterial);
    mace.position.set(0.38, 0.44, 0);
    mace.rotation.z = -0.3;
    group.add(mace);

    return this.attachSharedUnitBits(group);
  }

  private createFallenCaptainVisual(): UnitVisual {
    const group = new THREE.Group();

    const armorMaterial = new THREE.MeshStandardMaterial({ color: "#7c7b86", roughness: 0.68, metalness: 0.4 });
    const accentMaterial = new THREE.MeshStandardMaterial({ color: "#7f2f3d", roughness: 0.84, metalness: 0.12 });
    const weaponMaterial = new THREE.MeshStandardMaterial({ color: "#5c4944", roughness: 0.9, metalness: 0.08 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.58, 0.42), armorMaterial);
    body.position.y = 0.4;
    body.castShadow = true;
    group.add(body);

    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.38), armorMaterial);
    helmet.position.y = 0.8;
    helmet.castShadow = true;
    group.add(helmet);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.42), accentMaterial);
    crest.position.set(0, 0.98, 0);
    group.add(crest);

    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.42), accentMaterial);
    cape.position.set(0, 0.34, -0.22);
    group.add(cape);

    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.08), weaponMaterial);
    sword.position.set(0.36, 0.44, 0);
    sword.rotation.z = -0.3;
    group.add(sword);

    return this.attachSharedUnitBits(group);
  }

  private attachSharedUnitBits(group: THREE.Group): UnitVisual {
    const activeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.03, 12, 24),
      new THREE.MeshStandardMaterial({ color: "#ffce6f", emissive: "#5a3912" }),
    );
    activeRing.rotation.x = Math.PI / 2;
    activeRing.position.y = 0.05;
    activeRing.visible = false;
    activeRing.userData.isActive = false;
    group.add(activeRing);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 24),
      new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.22 }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    group.add(shadow);

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 1.1, 0.8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }),
    );
    hitbox.position.y = 0.5;
    group.add(hitbox);

    return { group, activeRing, hitbox };
  }

  private gridToWorld(position: GridPosition): THREE.Vector3 {
    const offsetX = (position.x - 3.5) * this.tileSize;
    const offsetZ = (position.y - 3.5) * this.tileSize;
    return new THREE.Vector3(offsetX, 0, offsetZ);
  }

  private disposeVisual(root: THREE.Object3D): void {
    root.traverse((object: THREE.Object3D) => {
      const mesh = object as THREE.Mesh;
      if (!("geometry" in mesh)) {
        return;
      }

      mesh.geometry.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        material.dispose();
      }
    });
  }
}
