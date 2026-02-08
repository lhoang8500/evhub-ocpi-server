/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

/**
 * Price Calculator Utility
 * 
 * Calculates charging session costs based on OCPI 2.2.1 Tariff structures
 * Handles complex pricing with multiple tariff elements and restrictions
 */

/**
 * Check if a tariff element's restrictions match the session context
 * 
 * @param {Object} restrictions - TariffRestrictions object
 * @param {Object} context - Session context
 * @param {Date} context.startTime - Session start time
 * @param {Date} context.currentTime - Current/end time
 * @param {number} context.totalKwh - Total energy consumed (kWh)
 * @param {number} context.totalSeconds - Total session duration (seconds)
 * @param {number} context.maxPower - Maximum power during session (kW)
 * @param {number} context.maxCurrent - Maximum current during session (A)
 * @returns {boolean} True if restrictions match
 */
function checkRestrictions(restrictions, context) {
  if (!restrictions) {
    return true; // No restrictions means always applicable
  }
  
  const { startTime, currentTime, totalKwh, totalSeconds, maxPower, maxCurrent } = context;
  
  // Check time of day (start_time, end_time)
  if (restrictions.start_time || restrictions.end_time) {
    const currentHourMin = `${String(currentTime.getUTCHours()).padStart(2, '0')}:${String(currentTime.getUTCMinutes()).padStart(2, '0')}`;
    
    if (restrictions.start_time && currentHourMin < restrictions.start_time) {
      return false;
    }
    
    if (restrictions.end_time && currentHourMin > restrictions.end_time) {
      return false;
    }
  }
  
  // Check date range (start_date, end_date)
  if (restrictions.start_date) {
    const startDate = new Date(restrictions.start_date);
    if (currentTime < startDate) {
      return false;
    }
  }
  
  if (restrictions.end_date) {
    const endDate = new Date(restrictions.end_date);
    if (currentTime > endDate) {
      return false;
    }
  }
  
  // Check day of week
  if (restrictions.day_of_week && Array.isArray(restrictions.day_of_week)) {
    const dayNames = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const currentDay = dayNames[currentTime.getUTCDay()];
    
    if (!restrictions.day_of_week.includes(currentDay)) {
      return false;
    }
  }
  
  // Check energy consumption (min_kwh, max_kwh)
  if (restrictions.min_kwh !== undefined && totalKwh < restrictions.min_kwh) {
    return false;
  }
  
  if (restrictions.max_kwh !== undefined && totalKwh > restrictions.max_kwh) {
    return false;
  }
  
  // Check power (min_power, max_power)
  if (restrictions.min_power !== undefined && maxPower < restrictions.min_power) {
    return false;
  }
  
  if (restrictions.max_power !== undefined && maxPower > restrictions.max_power) {
    return false;
  }
  
  // Check current (min_current, max_current)
  if (restrictions.min_current !== undefined && maxCurrent < restrictions.min_current) {
    return false;
  }
  
  if (restrictions.max_current !== undefined && maxCurrent > restrictions.max_current) {
    return false;
  }
  
  // Check duration (min_duration, max_duration)
  if (restrictions.min_duration !== undefined && totalSeconds < restrictions.min_duration) {
    return false;
  }
  
  if (restrictions.max_duration !== undefined && totalSeconds > restrictions.max_duration) {
    return false;
  }
  
  return true;
}

/**
 * Calculate cost for a single price component
 * 
 * @param {Object} priceComponent - PriceComponent object
 * @param {Object} sessionData - Session data
 * @param {number} sessionData.energyKwh - Total energy consumed (kWh)
 * @param {number} sessionData.chargingSeconds - Time spent charging (seconds)
 * @param {number} sessionData.parkingSeconds - Time spent parking (not charging)
 * @returns {Object} { cost, vat, total, breakdown }
 */
function calculateComponentCost(priceComponent, sessionData) {
  const { type, price, vat = 0, step_size } = priceComponent;
  const { energyKwh, chargingSeconds, parkingSeconds } = sessionData;
  
  let units = 0;
  let dimension = '';
  
  switch (type) {
    case 'ENERGY':
      // step_size is in Wh (e.g., 1000 = 1 kWh)
      const energyWh = energyKwh * 1000;
      units = Math.ceil(energyWh / step_size);
      dimension = 'kWh';
      break;
      
    case 'TIME':
      // step_size is in seconds (e.g., 60 = 1 minute)
      units = Math.ceil(chargingSeconds / step_size);
      dimension = 'time';
      break;
      
    case 'PARKING_TIME':
      // step_size is in seconds
      units = Math.ceil(parkingSeconds / step_size);
      dimension = 'parking';
      break;
      
    case 'FLAT':
      // Flat fee, no units
      units = 1;
      dimension = 'flat';
      break;
      
    default:
      throw new Error(`Unknown price component type: ${type}`);
  }
  
  const cost = units * price;
  const vatAmount = (cost * vat) / 100;
  const total = cost + vatAmount;
  
  return {
    type,
    dimension,
    units,
    price_per_unit: price,
    cost_excl_vat: cost,
    vat_percentage: vat,
    vat_amount: vatAmount,
    cost_incl_vat: total
  };
}

/**
 * Calculate total cost for a charging session based on tariff
 * 
 * @param {Object} tariff - Tariff object with elements
 * @param {Object} sessionData - Session data
 * @param {Date} sessionData.startTime - Session start time
 * @param {Date} sessionData.endTime - Session end time
 * @param {number} sessionData.energyKwh - Total energy consumed (kWh)
 * @param {number} sessionData.chargingSeconds - Time spent charging
 * @param {number} sessionData.parkingSeconds - Time spent parking (not charging)
 * @param {number} sessionData.maxPower - Maximum power (kW)
 * @param {number} sessionData.maxCurrent - Maximum current (A)
 * @returns {Object} Pricing breakdown
 */
function calculateSessionCost(tariff, sessionData) {
  const {
    startTime,
    endTime,
    energyKwh,
    chargingSeconds,
    parkingSeconds,
    maxPower = 0,
    maxCurrent = 0
  } = sessionData;
  
  const totalSeconds = chargingSeconds + parkingSeconds;
  
  // Context for restriction checking
  const context = {
    startTime: new Date(startTime),
    currentTime: new Date(endTime),
    totalKwh: energyKwh,
    totalSeconds,
    maxPower,
    maxCurrent
  };
  
  const breakdown = [];
  let totalCostExclVat = 0;
  let totalVat = 0;
  let totalCostInclVat = 0;
  
  // Process each tariff element
  for (const element of tariff.elements || []) {
    // Check if element's restrictions match
    if (!checkRestrictions(element.restrictions, context)) {
      continue; // Skip this element
    }
    
    // Calculate cost for each price component in this element
    for (const priceComponent of element.price_components || []) {
      const componentCost = calculateComponentCost(priceComponent, {
        energyKwh,
        chargingSeconds,
        parkingSeconds
      });
      
      breakdown.push(componentCost);
      totalCostExclVat += componentCost.cost_excl_vat;
      totalVat += componentCost.vat_amount;
      totalCostInclVat += componentCost.cost_incl_vat;
    }
  }
  
  // Apply min/max price limits if defined
  if (tariff.min_price) {
    const minExcl = tariff.min_price.excl_vat || 0;
    if (totalCostExclVat < minExcl) {
      totalCostExclVat = minExcl;
      totalCostInclVat = tariff.min_price.incl_vat || minExcl;
      totalVat = totalCostInclVat - totalCostExclVat;
    }
  }
  
  if (tariff.max_price) {
    const maxExcl = tariff.max_price.excl_vat;
    if (totalCostExclVat > maxExcl) {
      totalCostExclVat = maxExcl;
      totalCostInclVat = tariff.max_price.incl_vat || maxExcl;
      totalVat = totalCostInclVat - totalCostExclVat;
    }
  }
  
  return {
    currency: tariff.currency,
    total_cost: {
      excl_vat: Number(totalCostExclVat.toFixed(2)),
      incl_vat: Number(totalCostInclVat.toFixed(2))
    },
    total_vat: Number(totalVat.toFixed(2)),
    breakdown
  };
}

/**
 * Format price object for OCPI response
 * 
 * @param {number} exclVat - Price excluding VAT
 * @param {number} inclVat - Price including VAT
 * @returns {Object} OCPI Price object
 */
function formatPrice(exclVat, inclVat = null) {
  const price = {
    excl_vat: Number(exclVat.toFixed(2))
  };
  
  if (inclVat !== null) {
    price.incl_vat = Number(inclVat.toFixed(2));
  }
  
  return price;
}

module.exports = {
  calculateSessionCost,
  calculateComponentCost,
  checkRestrictions,
  formatPrice
};
