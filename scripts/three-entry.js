// The only parts of Three.js the game uses. After changing this list: npm run build:three
export {
    AdditiveBlending, AmbientLight, BoxGeometry, BufferAttribute, CanvasTexture, CapsuleGeometry, CircleGeometry, Color,
    ConeGeometry, CylinderGeometry, DirectionalLight, DynamicDrawUsage, Euler, Group, HemisphereLight, InstancedMesh,
    LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Plane, PlaneGeometry,
    PointLight, Quaternion, Raycaster, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2,
    Vector3, Vector4, WebGLRenderer
} from 'three';
export { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
