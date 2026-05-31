import { initBuffer } from './webgl-buffer.js';
import { render } from './webgl-draw.js';

let gl;
// A subdivision depth of 5 splits 5 times
const subdivisionDepth = 5; 

function calculateEdgeMidpoint(vertexA, vertexB) {
    const midpointX = (vertexA[0] + vertexB[0]) / 2.0;
    const midpointY = (vertexA[1] + vertexB[1]) / 2.0;
    return [midpointX, midpointY];
}

// Recursive function that divides a triangle into smaller sub-triangles
function runSerpenskiTriangle(bottomLeftVertex, topVertex, bottomRightVertex, depth, pointsArray) {
    if (depth === 0) {
        pointsArray.push(bottomLeftVertex[0], bottomLeftVertex[1]);
        pointsArray.push(topVertex[0], topVertex[1]);
        pointsArray.push(bottomRightVertex[0], bottomRightVertex[1]);
    } else {
        // Find the midpoints of each edge
        const leftEdgeMidpoint   = calculateEdgeMidpoint(bottomLeftVertex, topVertex);
        const bottomEdgeMidpoint = calculateEdgeMidpoint(bottomLeftVertex, bottomRightVertex);
        const rightEdgeMidpoint  = calculateEdgeMidpoint(topVertex, bottomRightVertex);

        // Recursively subdivide the three outer corner triangles leaving the center empty
        
        // Bottom Left corner triangle
        runSerpenskiTriangle(bottomLeftVertex, leftEdgeMidpoint, bottomEdgeMidpoint, depth - 1, pointsArray);
        
        // Top corner triangle
        runSerpenskiTriangle(leftEdgeMidpoint, topVertex, rightEdgeMidpoint, depth - 1, pointsArray);
        
        // Bottom Right corner triangle
        runSerpenskiTriangle(bottomEdgeMidpoint, rightEdgeMidpoint, bottomRightVertex, depth - 1, pointsArray);
    }
}

async function loadShaders(gl) {
    const vsSource = await (await fetch('vertex-shader.glsl')).text();
    const fsSource = await (await fetch('fragment-shader.glsl')).text();

    const vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, vsSource);
    gl.compileShader(vs);

    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, fsSource);
    gl.compileShader(fs);

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    return program;
}

export async function init() {
    const canvas = document.getElementById("gl-canvas");
    gl = canvas.getContext('webgl2');
    if (!gl) {
        alert("WebGL 2.0 isn't available");
        return;
    }

    const bottomLeft  = [-0.5, -0.5]; // Bottom Left
    const middle      = [ 0.0,  0.5]; // Middle
    const bottomRight = [ 0.5, -0.5]; // Bottom Right

    const points = [];
    runSerpenskiTriangle(bottomLeft, middle, bottomRight, subdivisionDepth, points);

    const numPoints = points.length / 2;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(1.0, 1.0, 1.0, 1.0);

    const program = await loadShaders(gl);
    gl.useProgram(program);

    const buffer = initBuffer(gl, points);
    const positionLoc = gl.getAttribLocation(program, "aPosition");
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(positionLoc);

    render(gl, numPoints);
}

window.addEventListener('DOMContentLoaded', init);