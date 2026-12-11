/**
 * Core tests for 油漆桶上的平米数
 * Tests paint coverage calculator core logic
 */

const test = require('node:test');
const assert = require('node:assert');
const PaintCore = require('../core.js');

test('calculateRoomArea - basic calculation', () => {
  const result = PaintCore.calculateRoomArea({
    length: 4.5,
    width: 3.6,
    height: 2.8,
    paintCeiling: false
  });
  
  // Wall area = 2 × (4.5 + 3.6) × 2.8 = 45.36
  assert.ok(Math.abs(result.wallArea - 45.36) < 0.00001);
  assert.strictEqual(result.ceilingArea, 0);
  assert.ok(Math.abs(result.totalArea - 45.36) < 0.00001);
});

test('calculateRoomArea - with ceiling', () => {
  const result = PaintCore.calculateRoomArea({
    length: 4.5,
    width: 3.6,
    height: 2.8,
    paintCeiling: true
  });
  
  // Ceiling area = 4.5 × 3.6 = 16.2
  assert.ok(Math.abs(result.wallArea - 45.36) < 0.00001);
  assert.strictEqual(result.ceilingArea, 16.2);
  assert.ok(Math.abs(result.totalArea - (45.36 + 16.2)) < 0.00001);
});

test('calculateRoomArea - rejects zero/negative dimensions', () => {
  assert.throws(() => {
    PaintCore.calculateRoomArea({ length: 0, width: 3, height: 2.5, paintCeiling: false });
  }, /房间尺寸必须大于 0/);
  
  assert.throws(() => {
    PaintCore.calculateRoomArea({ length: 4, width: -1, height: 2.5, paintCeiling: false });
  }, /房间尺寸必须大于 0/);
});

test('calculateRoomArea - rejects excessive dimensions', () => {
  assert.throws(() => {
    PaintCore.calculateRoomArea({ length: 60, width: 3, height: 2.5, paintCeiling: false });
  }, /房间尺寸超出合理范围/);
  
  assert.throws(() => {
    PaintCore.calculateRoomArea({ length: 4, width: 3, height: 15, paintCeiling: false });
  }, /房间尺寸超出合理范围/);
});

test('calculateOpeningsArea - doors and windows', () => {
  const doors = [{ width: 0.9, height: 2.1, count: 1 }];
  const windows = [{ width: 1.5, height: 1.5, count: 1 }];
  
  const result = PaintCore.calculateOpeningsArea(doors, windows);
  
  // 0.9 × 2.1 + 1.5 × 1.5 = 1.89 + 2.25 = 4.14
  assert.ok(Math.abs(result - 4.14) < 0.00001);
});

test('calculateOpeningsArea - multiple openings', () => {
  const doors = [
    { width: 0.9, height: 2.1, count: 2 },
    { width: 1.2, height: 2.0, count: 1 }
  ];
  const windows = [
    { width: 1.5, height: 1.5, count: 2 },
    { width: 0.8, height: 0.6, count: 1 }
  ];
  
  const result = PaintCore.calculateOpeningsArea(doors, windows);
  
  // Doors: (0.9 × 2.1 × 2) + (1.2 × 2.0 × 1) = 3.78 + 2.4 = 6.18
  // Windows: (1.5 × 1.5 × 2) + (0.8 × 0.6 × 1) = 4.5 + 0.48 = 4.98
  // Total: 6.18 + 4.98 = 11.16
  assert.strictEqual(result, 11.16);
});

test('calculateOpeningsArea - rejects negative values', () => {
  assert.throws(() => {
    PaintCore.calculateOpeningsArea([{ width: -0.9, height: 2.1, count: 1 }], []);
  }, /门窗尺寸和数量不能为负数/);
  
  assert.throws(() => {
    PaintCore.calculateOpeningsArea([], [{ width: 1.5, height: 1.5, count: -1 }]);
  }, /门窗尺寸和数量不能为负数/);
});

test('calculateNetArea - normal case', () => {
  const netArea = PaintCore.calculateNetArea(45.36, 4.14);
  assert.strictEqual(netArea, 41.22);
});

test('calculateNetArea - rejects when openings >= total area', () => {
  assert.throws(() => {
    PaintCore.calculateNetArea(10, 10);
  }, /开口面积大于或等于墙面总面积/);
  
  assert.throws(() => {
    PaintCore.calculateNetArea(10, 15);
  }, /开口面积大于或等于墙面总面积/);
});

test('calculatePaintRequirements - default scenario', () => {
  const result = PaintCore.calculatePaintRequirements({
    netArea: 41.22,
    coverageRate: 10,
    coats: 2,
    bucketSize: 5
  });
  
  // Liters needed = (41.22 × 2) / 10 = 8.244
  assert.ok(Math.abs(result.litersNeeded - 8.244) < 0.00001);
  // Buckets = ceil(8.244 / 5) = 2
  assert.strictEqual(result.bucketsNeeded, 2);
  // Total = 2 × 5 = 10
  assert.strictEqual(result.totalLiters, 10);
  // Leftover = 10 - 8.244 = 1.756
  assert.ok(Math.abs(result.leftoverLiters - 1.756) < 0.00001);
  // Leftover area = 1.756 × 10 = 17.56
  assert.ok(Math.abs(result.leftoverArea - 17.56) < 0.00001);
  // Leftover % = (1.756 / 10) × 100 = 17.56%
  assert.ok(Math.abs(result.leftoverPercentage - 17.56) < 0.00001);
  assert.strictEqual(result.coverageWarning, null);
});

test('calculatePaintRequirements - warns on extreme coverage rate', () => {
  const result1 = PaintCore.calculatePaintRequirements({
    netArea: 20,
    coverageRate: 2,
    coats: 1,
    bucketSize: 5
  });
  assert.strictEqual(result1.coverageWarning, '覆盖率异常，请核对涂料桶标签');
  
  const result2 = PaintCore.calculatePaintRequirements({
    netArea: 20,
    coverageRate: 30,
    coats: 1,
    bucketSize: 5
  });
  assert.strictEqual(result2.coverageWarning, '覆盖率异常，请核对涂料桶标签');
  
  const result3 = PaintCore.calculatePaintRequirements({
    netArea: 20,
    coverageRate: 10,
    coats: 1,
    bucketSize: 5
  });
  assert.strictEqual(result3.coverageWarning, null);
});

test('calculatePaintRequirements - validates inputs', () => {
  assert.throws(() => {
    PaintCore.calculatePaintRequirements({
      netArea: 0,
      coverageRate: 10,
      coats: 2,
      bucketSize: 5
    });
  }, /净面积必须大于 0/);
  
  assert.throws(() => {
    PaintCore.calculatePaintRequirements({
      netArea: 20,
      coverageRate: -5,
      coats: 2,
      bucketSize: 5
    });
  }, /覆盖率必须大于 0/);
  
  assert.throws(() => {
    PaintCore.calculatePaintRequirements({
      netArea: 20,
      coverageRate: 10,
      coats: 0,
      bucketSize: 5
    });
  }, /涂刷遍数必须在 1-5 之间/);
  
  assert.throws(() => {
    PaintCore.calculatePaintRequirements({
      netArea: 20,
      coverageRate: 10,
      coats: 6,
      bucketSize: 5
    });
  }, /涂刷遍数必须在 1-5 之间/);
  
  assert.throws(() => {
    PaintCore.calculatePaintRequirements({
      netArea: 20,
      coverageRate: 10,
      coats: 2,
      bucketSize: 0
    });
  }, /桶规格必须大于 0/);
});

test('calculateCost - per liter pricing', () => {
  const result = PaintCore.calculateCost({
    totalLiters: 10,
    netArea: 41.22,
    pricePerLiter: 50,
    pricePerBucket: 0,
    bucketSize: 5,
    bucketsNeeded: 2
  });
  
  assert.strictEqual(result.totalCost, 500);
  assert.strictEqual(Math.round(result.costPerSqm * 100) / 100, 12.13);
  assert.strictEqual(result.priceType, 'per_liter');
});

test('calculateCost - per bucket pricing', () => {
  const result = PaintCore.calculateCost({
    totalLiters: 10,
    netArea: 41.22,
    pricePerLiter: 0,
    pricePerBucket: 240,
    bucketSize: 5,
    bucketsNeeded: 2
  });
  
  assert.strictEqual(result.totalCost, 480);
  // 480 / 41.22 = 11.646..., rounds to 11.65
  assert.ok(Math.abs(result.costPerSqm - 11.6459) < 0.01);
  assert.strictEqual(result.priceType, 'per_bucket');
});

test('calculateCost - no pricing returns null', () => {
  const result = PaintCore.calculateCost({
    totalLiters: 10,
    netArea: 41.22,
    pricePerLiter: 0,
    pricePerBucket: 0,
    bucketSize: 5,
    bucketsNeeded: 2
  });
  
  assert.strictEqual(result, null);
});

test('generateRecommendations - high leftover suggests larger size', () => {
  const results = {
    litersNeeded: 8,
    bucketsNeeded: 2,
    leftoverLiters: 2.2,
    leftoverPercentage: 22, // > 20%
    coverageWarning: null
  };
  
  const recommendations = PaintCore.generateRecommendations(
    results,
    5,
    [0.5, 1, 2.5, 5, 10, 15]
  );
  
  // With 22% leftover, should trigger recommendation
  assert.ok(recommendations.length > 0);
});

test('generateRecommendations - low leftover suggests extra', () => {
  const results = {
    litersNeeded: 9.8,
    bucketsNeeded: 2,
    leftoverLiters: 0.2,
    leftoverPercentage: 2,
    coverageWarning: null
  };
  
  const recommendations = PaintCore.generateRecommendations(
    results,
    5,
    [0.5, 1, 2.5, 5, 10, 15]
  );
  
  assert.ok(recommendations.some(r => r.includes('多备')));
});

test('generateRecommendations - includes coverage warning', () => {
  const results = {
    litersNeeded: 10,
    bucketsNeeded: 2,
    leftoverLiters: 0,
    leftoverPercentage: 0,
    coverageWarning: '覆盖率异常，请核对涂料桶标签'
  };
  
  const recommendations = PaintCore.generateRecommendations(
    results,
    5,
    [0.5, 1, 2.5, 5, 10, 15]
  );
  
  assert.ok(recommendations.includes('覆盖率异常，请核对涂料桶标签'));
});

test('calculate - full pipeline with default scenario', () => {
  const input = {
    room: {
      length: 4.5,
      width: 3.6,
      height: 2.8,
      paintCeiling: false
    },
    doors: [{ width: 0.9, height: 2.1, count: 1 }],
    windows: [{ width: 1.5, height: 1.5, count: 1 }],
    coverageRate: 10,
    coats: 2,
    bucketSize: 5,
    pricePerLiter: 0,
    pricePerBucket: 0
  };
  
  const result = PaintCore.calculate(input);
  
  // Check areas
  assert.ok(Math.abs(result.areas.wall - 45.36) < 0.00001);
  assert.strictEqual(result.areas.ceiling, 0);
  assert.ok(Math.abs(result.areas.total - 45.36) < 0.00001);
  assert.ok(Math.abs(result.areas.openings - 4.14) < 0.00001);
  assert.ok(Math.abs(result.areas.net - 41.22) < 0.00001);
  
  // Check paint requirements
  assert.ok(Math.abs(result.paint.litersNeeded - 8.244) < 0.00001);
  assert.strictEqual(result.paint.bucketsNeeded, 2);
  assert.strictEqual(result.paint.totalLiters, 10);
  assert.ok(Math.abs(result.paint.leftoverLiters - 1.756) < 0.00001);
  assert.ok(Math.abs(result.paint.leftoverArea - 17.56) < 0.00001);
  assert.ok(Math.abs(result.paint.leftoverPercentage - 17.56) < 0.00001);
  
  // Check cost (should be null)
  assert.strictEqual(result.cost, null);
  
  // Check recommendations array exists
  assert.ok(Array.isArray(result.recommendations));
});

test('calculate - small bathroom scenario', () => {
  const input = {
    room: {
      length: 1.5,
      width: 1.2,
      height: 2.5,
      paintCeiling: true
    },
    doors: [{ width: 0.7, height: 2.0, count: 1 }],
    windows: [{ width: 0.5, height: 0.5, count: 1 }],
    coverageRate: 10,
    coats: 2,
    bucketSize: 2.5
  };
  
  const result = PaintCore.calculate(input);
  
  // Wall: 2 × (1.5 + 1.2) × 2.5 = 13.5
  // Ceiling: 1.5 × 1.2 = 1.8
  // Total: 15.3
  // Openings: 0.7 × 2.0 + 0.5 × 0.5 = 1.4 + 0.25 = 1.65
  // Net: 15.3 - 1.65 = 13.65
  assert.strictEqual(result.areas.net, 13.65);
  
  // Liters: (13.65 × 2) / 10 = 2.73
  assert.strictEqual(result.paint.litersNeeded, 2.73);
  
  // Buckets: ceil(2.73 / 2.5) = 2
  assert.strictEqual(result.paint.bucketsNeeded, 2);
});

test('random validation - 100 scenarios with independent recalculation', () => {
  const seed = 12345;
  let rng = seed;
  
  // Simple LCG random number generator for reproducibility
  function random() {
    rng = (rng * 1103515245 + 12345) & 0x7fffffff;
    return rng / 0x7fffffff;
  }
  
  for (let i = 0; i < 100; i++) {
    // Generate random valid inputs
    const length = 2 + random() * 8; // 2-10m
    const width = 2 + random() * 6; // 2-8m
    const height = 2.2 + random() * 1.3; // 2.2-3.5m
    const paintCeiling = random() > 0.5;
    const doorWidth = 0.8 + random() * 0.4; // 0.8-1.2m
    const doorHeight = 1.9 + random() * 0.3; // 1.9-2.2m
    const windowWidth = 0.8 + random() * 1.2; // 0.8-2.0m
    const windowHeight = 0.8 + random() * 1.2; // 0.8-2.0m
    const coverageRate = 7 + random() * 8; // 7-15 m²/L
    const coats = 1 + Math.floor(random() * 2); // 1-2
    const bucketSize = [2.5, 5, 10][Math.floor(random() * 3)];
    
    const input = {
      room: { length, width, height, paintCeiling },
      doors: [{ width: doorWidth, height: doorHeight, count: 1 }],
      windows: [{ width: windowWidth, height: windowHeight, count: 1 }],
      coverageRate,
      coats,
      bucketSize
    };
    
    const result = PaintCore.calculate(input);
    
    // Independent recalculation
    const wallArea = 2 * (length + width) * height;
    const ceilingArea = paintCeiling ? length * width : 0;
    const totalArea = wallArea + ceilingArea;
    const openingsArea = doorWidth * doorHeight + windowWidth * windowHeight;
    const netArea = totalArea - openingsArea;
    const litersNeeded = (netArea * coats) / coverageRate;
    const bucketsNeeded = Math.ceil(litersNeeded / bucketSize);
    const totalLiters = bucketsNeeded * bucketSize;
    
    // Verify key calculations
    assert.strictEqual(result.areas.wall, wallArea);
    assert.strictEqual(result.areas.ceiling, ceilingArea);
    assert.strictEqual(result.areas.total, totalArea);
    assert.strictEqual(result.areas.openings, openingsArea);
    assert.strictEqual(result.areas.net, netArea);
    assert.strictEqual(result.paint.litersNeeded, litersNeeded);
    assert.strictEqual(result.paint.bucketsNeeded, bucketsNeeded);
    assert.strictEqual(result.paint.totalLiters, totalLiters);
    
    // Verify conservation: leftover + needed = total
    const totalCheck = result.paint.leftoverLiters + result.paint.litersNeeded;
    assert.ok(Math.abs(totalCheck - totalLiters) < 0.0001);
  }
});
