/**
 * SalaryWiseCalc - Calculator logic
 * Converts hourly ↔ yearly, with basic tax estimation
 */

(function () {
  'use strict';

  const HOURS_PER_WEEK = 40;
  const WEEKS_PER_YEAR = 52;

  // IRS Rev. Proc. 2025-32: 2026 single-filer taxable-income brackets.
  const STANDARD_DEDUCTION = 16100;
  const BRACKETS = [
    [12400, .10], [50400, .12], [105700, .22], [201775, .24],
    [256225, .32], [640600, .35], [Infinity, .37]
  ];
  function formatCurrency(num, symbol) {
    if (symbol) {
      if (num === null || num === undefined || isNaN(num)) return '—';
      const formatted = new Intl.NumberFormat('en', { maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(Math.round(num));
      return symbol + formatted;
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(num);
  }

  function calculateHourlyFromYearly(yearly) {
    const hoursPerYear = HOURS_PER_WEEK * WEEKS_PER_YEAR;
    return yearly / hoursPerYear;
  }

  function calculateYearlyFromHourly(hourly) {
    return hourly * HOURS_PER_WEEK * WEEKS_PER_YEAR;
  }

  function estimateTax(grossAnnual) {
    const taxable = Math.max(0, grossAnnual - STANDARD_DEDUCTION);
    let lower = 0;
    let tax = 0;
    for (const [upper, rate] of BRACKETS) {
      tax += Math.max(0, Math.min(taxable, upper) - lower) * rate;
      if (taxable <= upper) break;
      lower = upper;
    }
    return tax;
  }

  function initCalculator(container) {
    if (!container) return;

    const type = container.dataset.calculator;
    const currencySymbol = container.dataset.currencySymbol || null;
    const hourlyInput = container.querySelector('[data-input="hourly"]');
    const yearlyInput = container.querySelector('[data-input="yearly"]');

    const outGrossYearly = container.querySelector('[data-output="gross-yearly"]');
    const outGrossHourly = container.querySelector('[data-output="gross-hourly"]');
    const outMonthlyGross = container.querySelector('[data-output="monthly-gross"]');
    const outTax = container.querySelector('[data-output="tax-estimate"]');
    const outNet = container.querySelector('[data-output="net-yearly"]');
    const resultsRegion = container.querySelector('.results-box, .results-section');

    if (resultsRegion) {
      resultsRegion.setAttribute('aria-live', 'polite');
      resultsRegion.setAttribute('aria-atomic', 'true');
    }

    let isUpdating = false;

    function update(source) {
      if (isUpdating) return;
      isUpdating = true;

      let hourly = Math.max(0, Number(hourlyInput?.value) || 0);
      let yearly = Math.max(0, Number(yearlyInput?.value) || 0);
      if (!Number.isFinite(hourly)) hourly = 0;
      if (!Number.isFinite(yearly)) yearly = 0;
      if (type === 'hourly-to-salary' || (type === 'main' && (source === 'hourly' || (!source && hourly > 0)))) {
        yearly = calculateYearlyFromHourly(hourly);
        if (yearlyInput) yearlyInput.value = hourly ? Math.round(yearly) : '';
      } else {
        hourly = calculateHourlyFromYearly(yearly);
        if (hourlyInput) hourlyInput.value = yearly ? hourly.toFixed(2) : '';
      }
      const grossAnnual = Number.isFinite(yearly) ? yearly : 0;
      const noTax = container.dataset.noTax === 'true';
      const taxAmount = noTax ? 0 : estimateTax(grossAnnual);
      const netAnnual = grossAnnual - taxAmount;

      const fmt = (n) => formatCurrency(n, currencySymbol);

      if (outGrossYearly) outGrossYearly.textContent = fmt(grossAnnual);
      if (outGrossHourly) outGrossHourly.textContent = fmt(hourly);
      if (outMonthlyGross) outMonthlyGross.textContent = fmt(grossAnnual / 12);
      if (outTax) outTax.textContent = fmt(taxAmount);
      if (outNet) outNet.textContent = fmt(netAnnual);

      isUpdating = false;
    }

    if (hourlyInput) {
      if (!hourlyInput.getAttribute('aria-label') && !container.querySelector(`label[for="${hourlyInput.id}"]`)) {
        hourlyInput.setAttribute('aria-label', 'Hourly rate');
      }
      hourlyInput.addEventListener('input', () => update('hourly'));
    }
    if (yearlyInput) {
      if (!yearlyInput.getAttribute('aria-label') && !container.querySelector(`label[for="${yearlyInput.id}"]`)) {
        yearlyInput.setAttribute('aria-label', 'Annual salary');
      }
      yearlyInput.addEventListener('input', () => update('yearly'));
    }

    update();
  }

  document.querySelectorAll('[data-calculator]').forEach(initCalculator);
})();
