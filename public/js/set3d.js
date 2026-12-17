// Puts a level's furniture together into a few meshes: solid things, lamps, light pools, shadows, pictures.
// The result has the same shape for every level, so the view can light it, dim it and empty it.
//
// seats: what the AI's running time costs. { x, z, y, turn, person | lamp | fire }; seat i owns entry i of the desk lights.

import * as THREE from './vendor/three.min.js';
import { ball, part, quad } from './models3d.js';

export class SetBuilder {
    constructor(dot, material) {
        Object.assign(this, { dot, material, solid: [], lit: [], glows: [], shadows: [], pictures: [], bulbs: [], pools: [], seats: [], marks: {}, made: {} });
        this.matrix = new THREE.Matrix4();
    }

    put(list, geometry, x, y, z, turn = 0) { list.push(geometry.clone().applyMatrix4(this.matrix.makeRotationY(turn).setPosition(x, y, z))); }

    // One thing on the ground with its shadow; shade = [width, depth]
    thing(make, x, z, turn = 0, shade = [150, 100]) {
        this.put(this.solid, this.made[make.name] ??= make(), x, 0, z, turn);
        if (shade) this.put(this.shadows, quad(...shade, '#000000'), x, 0.8, z, turn);
    }

    glow(x, y, z, size, color, k = 1) { this.put(this.glows, quad(size, size, new THREE.Color(color).multiplyScalar(k)), x, y, z); }

    // A seat with a lamp: a bulb and its pool of light, both of which can go out
    lamp(x, z, { height = 112, size = 210, color = '#ffb45e', dz = 0, ...rest } = {}) {
        this.put(this.bulbs, part(ball(5, 8), '#ffd9a0'), x, height, z + dz);
        this.put(this.pools, quad(size, size, color), x, 1.6, z + 14);
        this.seats.push({ x, z, turn: 9, desk: this.seats.length, here: 1, rank: 0, lamp: true, ...rest });
    }

    seat(seat) { this.seats.push({ turn: 9, desk: this.seats.length, here: 1, rank: 0, ...seat }); }

    finish({ map, rest = {} } = {}) {
        const { dot } = this, flat = { map: dot, vertexColors: true, transparent: true, depthWrite: false };
        const group = new THREE.Group(), deskLights = [], lamps = [];
        const add = (list, material, order) => {
            if (!list.length) return null;
            const mesh = new THREE.Mesh(THREE.mergeGeometries(list), material);
            mesh.renderOrder = order;
            group.add(mesh);
            return mesh;
        };
        const glowing = opacity => new THREE.MeshBasicMaterial({ ...flat, opacity, blending: THREE.AdditiveBlending, toneMapped: false });
        add(this.solid, this.material, 0);
        add(this.shadows, new THREE.MeshBasicMaterial({ ...flat, opacity: 0.7 }), 1);
        add(this.lit, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 0);
        const glows = glowing(0.4);
        add(this.glows, glows, 2);
        const screens = new THREE.MeshBasicMaterial({ map: map || null, vertexColors: true, toneMapped: false });
        add(this.pictures, screens, 0);
        for (const [list, material, order] of [[this.bulbs, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 0], [this.pools, glowing(0.34), 2]]) {
            const mesh = add(list, material, order);
            if (mesh) lamps.push(material);
            if (mesh) deskLights.push({ mesh, full: mesh.geometry.attributes.color.array.slice(), perDesk: mesh.geometry.attributes.color.count / list.length, dark: list === this.bulbs ? 0.16 : 0 });
        }
        [...this.seats].sort((a, b) => Math.sin(a.desk * 12.9) - Math.sin(b.desk * 12.9)).forEach((seat, rank) => { seat.rank = rank; });
        group.userData = { seats: this.seats, marks: this.marks, screens, glows, deskLights, lamps, ...rest };
        return group;
    }
}
