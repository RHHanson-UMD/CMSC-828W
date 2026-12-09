// Parameter counts and empirical risk, checked against hand-counted values.
import test from 'node:test';
import assert from 'node:assert/strict';
import {convParams,denseParams,comparison,empiricalRisk} from '../site/lessons/erm-architectures-model.mjs';

test('a 3×3 convolution from 3 channels to 16 filters has 3·3·3·16 weights and 16 biases',()=>{
 assert.equal(convParams(3,3,3,16),432+16);
 assert.equal(convParams(3,3,3,16),448);
});
test('the figure compares the convolution with two dense layers on a 32×32×3 input',()=>{
 // 3072 inputs. Dense to 16 units: 3072·16 + 16. Dense to 32·32·16 = 16384 units: 3072·16384 + 16384.
 assert.deepEqual(comparison(16),{inputs:3072,outputs:16384,conv:448,dense:49168,denseSameShape:50348032});
 assert.equal(comparison(1).conv,28);
 assert.equal(comparison(64).conv,1792);
});
test('the convolution count does not depend on the image size; the dense counts do',()=>{
 assert.equal(comparison(16,{height:224,width:224}).conv,comparison(16).conv);
 assert.ok(comparison(16,{height:64,width:64}).dense>comparison(16).dense);
});
test('worked example: 5×5 convolution on 16 channels with 32 filters, and the two dense layers',()=>{
 assert.equal(convParams(5,5,16,32),12800+32);
 assert.equal(denseParams(16384,32),524320);
 assert.equal(denseParams(16384,32768),2**29+32768);
 assert.equal(denseParams(16384,32768),536903680);
});
test('worked example: empirical risk of four squared errors',()=>{
 assert.ok(Math.abs(empiricalRisk([0.8,0.1,0.6,0.3],[1,0,1,0])-(0.04+0.01+0.16+0.09)/4)<1e-12);
 assert.ok(Math.abs(empiricalRisk([0.8,0.1,0.6,0.3],[1,0,1,0])-0.075)<1e-12);
 assert.throws(()=>comparison(0),RangeError);
});
