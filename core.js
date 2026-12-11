/**
 * 油漆桶上的平米数 - Core Calculation Module
 * Paint coverage calculator core logic
 */

const PaintCore = {
  /**
   * Calculate room surface area
   * @param {Object} room - Room dimensions
   * @param {number} room.length - Room length in meters
   * @param {number} room.width - Room width in meters
   * @param {number} room.height - Room height in meters
   * @param {boolean} room.paintCeiling - Whether to paint ceiling
   * @returns {Object} - { wallArea, ceilingArea, totalArea }
   */
  calculateRoomArea(room) {
    const { length, width, height, paintCeiling } = room;
    
    // Validate inputs
    if (length <= 0 || width <= 0 || height <= 0) {
      throw new Error('房间尺寸必须大于 0');
    }
    if (length > 50 || width > 50 || height > 10) {
      throw new Error('房间尺寸超出合理范围');
    }
    
    const wallArea = 2 * (length + width) * height;
    const ceilingArea = paintCeiling ? length * width : 0;
    const totalArea = wallArea + ceilingArea;
    
    return { wallArea, ceilingArea, totalArea };
  },

  /**
   * Calculate total openings area (doors and windows)
   * @param {Array} doors - Array of {width, height, count}
   * @param {Array} windows - Array of {width, height, count}
   * @returns {number} - Total openings area in m²
   */
  calculateOpeningsArea(doors, windows) {
    let total = 0;
    
    for (const door of doors) {
      if (door.width < 0 || door.height < 0 || door.count < 0) {
        throw new Error('门窗尺寸和数量不能为负数');
      }
      total += door.width * door.height * door.count;
    }
    
    for (const window of windows) {
      if (window.width < 0 || window.height < 0 || window.count < 0) {
        throw new Error('门窗尺寸和数量不能为负数');
      }
      total += window.width * window.height * window.count;
    }
    
    return total;
  },

  /**
   * Calculate net paintable area
   * @param {number} totalArea - Total wall + ceiling area
   * @param {number} openingsArea - Total openings area to subtract
   * @returns {number} - Net area in m²
   */
  calculateNetArea(totalArea, openingsArea) {
    const netArea = totalArea - openingsArea;
    
    if (netArea <= 0) {
      throw new Error('开口面积大于或等于墙面总面积，请检查输入');
    }
    
    return netArea;
  },

  /**
   * Calculate paint requirements
   * @param {Object} params - Calculation parameters
   * @param {number} params.netArea - Net paintable area in m²
   * @param {number} params.coverageRate - Coverage rate in m²/L
   * @param {number} params.coats - Number of coats
   * @param {number} params.bucketSize - Bucket size in liters
   * @returns {Object} - Paint requirements
   */
  calculatePaintRequirements(params) {
    const { netArea, coverageRate, coats, bucketSize } = params;
    
    // Validate inputs
    if (netArea <= 0) {
      throw new Error('净面积必须大于 0');
    }
    if (coverageRate <= 0) {
      throw new Error('覆盖率必须大于 0');
    }
    if (coats < 1 || coats > 5) {
      throw new Error('涂刷遍数必须在 1-5 之间');
    }
    if (bucketSize <= 0) {
      throw new Error('桶规格必须大于 0');
    }
    
    // Warn about extreme coverage rates
    const coverageWarning = coverageRate < 3 || coverageRate > 25
      ? '覆盖率异常，请核对涂料桶标签'
      : null;
    
    // Calculate liters needed
    const litersNeeded = (netArea * coats) / coverageRate;
    
    // Calculate buckets needed (round up)
    const bucketsNeeded = Math.ceil(litersNeeded / bucketSize);
    
    // Calculate leftover
    const totalLiters = bucketsNeeded * bucketSize;
    const leftoverLiters = totalLiters - litersNeeded;
    const leftoverArea = leftoverLiters * coverageRate;
    
    return {
      litersNeeded,
      bucketsNeeded,
      totalLiters,
      leftoverLiters,
      leftoverArea,
      leftoverPercentage: (leftoverLiters / totalLiters) * 100,
      coverageWarning
    };
  },

  /**
   * Calculate cost if price is provided
   * @param {Object} params - Cost parameters
   * @param {number} params.totalLiters - Total liters to purchase
   * @param {number} params.netArea - Net area painted
   * @param {number} params.pricePerLiter - Price per liter (optional)
   * @param {number} params.pricePerBucket - Price per bucket (optional)
   * @param {number} params.bucketSize - Bucket size for per-bucket pricing
   * @param {number} params.bucketsNeeded - Number of buckets
   * @returns {Object|null} - Cost analysis or null if no price provided
   */
  calculateCost(params) {
    const { totalLiters, netArea, pricePerLiter, pricePerBucket, bucketSize, bucketsNeeded } = params;
    
    let totalCost = null;
    
    if (pricePerLiter > 0) {
      totalCost = totalLiters * pricePerLiter;
    } else if (pricePerBucket > 0) {
      totalCost = bucketsNeeded * pricePerBucket;
    } else {
      return null;
    }
    
    const costPerSqm = totalCost / netArea;
    
    return {
      totalCost,
      costPerSqm,
      priceType: pricePerLiter > 0 ? 'per_liter' : 'per_bucket'
    };
  },

  /**
   * Generate recommendations based on results
   * @param {Object} results - Paint requirements results
   * @param {number} bucketSize - Current bucket size
   * @param {Array} availableSizes - Available bucket sizes
   * @returns {Array} - Array of recommendation strings
   */
  generateRecommendations(results, bucketSize, availableSizes) {
    const recommendations = [];
    
    // Check leftover percentage
    if (results.leftoverPercentage > 20) {
      // Find if larger bucket size could be more economical
      const largerSizes = availableSizes.filter(size => size > bucketSize);
      if (largerSizes.length > 0) {
        const nextSize = largerSizes[0];
        const bucketsWithLarger = Math.ceil(results.litersNeeded / nextSize);
        const leftoverWithLarger = (bucketsWithLarger * nextSize) - results.litersNeeded;
        const leftoverPctWithLarger = (leftoverWithLarger / (bucketsWithLarger * nextSize)) * 100;
        
        if (leftoverPctWithLarger < results.leftoverPercentage) {
          recommendations.push(`考虑购买 ${bucketsWithLarger} 桶 ${nextSize}L 规格，可减少剩余量`);
        }
      }
    } else if (results.leftoverPercentage < 5) {
      // Very little leftover - suggest buying extra
      recommendations.push('剩余量较少，建议多备 0.5-1 桶应对补刷或损耗');
    }
    
    // Add coverage warning if present
    if (results.coverageWarning) {
      recommendations.push(results.coverageWarning);
    }
    
    return recommendations;
  },

  /**
   * Complete calculation pipeline
   * @param {Object} input - All input parameters
   * @returns {Object} - Complete results
   */
  calculate(input) {
    const {
      room,
      doors = [],
      windows = [],
      coverageRate,
      coats,
      bucketSize,
      pricePerLiter = 0,
      pricePerBucket = 0,
      availableSizes = [0.5, 1, 2.5, 5, 10, 15, 18, 20]
    } = input;
    
    // Calculate areas
    const roomAreas = this.calculateRoomArea(room);
    const openingsArea = this.calculateOpeningsArea(doors, windows);
    const netArea = this.calculateNetArea(roomAreas.totalArea, openingsArea);
    
    // Calculate paint requirements
    const paintReq = this.calculatePaintRequirements({
      netArea,
      coverageRate,
      coats,
      bucketSize
    });
    
    // Calculate cost if provided
    const cost = this.calculateCost({
      totalLiters: paintReq.totalLiters,
      netArea,
      pricePerLiter,
      pricePerBucket,
      bucketSize,
      bucketsNeeded: paintReq.bucketsNeeded
    });
    
    // Generate recommendations
    const recommendations = this.generateRecommendations(paintReq, bucketSize, availableSizes);
    
    return {
      areas: {
        wall: roomAreas.wallArea,
        ceiling: roomAreas.ceilingArea,
        total: roomAreas.totalArea,
        openings: openingsArea,
        net: netArea
      },
      paint: {
        litersNeeded: paintReq.litersNeeded,
        bucketsNeeded: paintReq.bucketsNeeded,
        totalLiters: paintReq.totalLiters,
        leftoverLiters: paintReq.leftoverLiters,
        leftoverArea: paintReq.leftoverArea,
        leftoverPercentage: paintReq.leftoverPercentage
      },
      cost,
      recommendations
    };
  }
};

// Export for Node.js testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PaintCore;
}

// Export for browser
if (typeof window !== 'undefined') {
  window.AppCore = PaintCore;
}
