import { clamp, linspace } from './mathUtils';

export interface PhCalibrationResult {
  nernstSlopeMvPerPh: number; // theoretical at T
  measuredSlopeMvPerPh: number;
  slopeEfficiencyPct: number; // 95..105% acceptable
  asymmetryOffsetMv: number; // E at pH 7.00
  samplePh: number;
  electrodeOk: boolean;
}

export function calibratePhElectrode(params: {
  tempC: number;
  mvAtPh4: number;
  mvAtPh7: number;
  mvAtPh10: number;
  sampleMv: number;
}): PhCalibrationResult {
  const T = clamp(params.tempC, 0, 100) + 273.15;
  // Nernst slope: -2.302585 * R * T / F * 1000 mV/pH
  const R = 8.314462618;
  const F = 96485.33212;
  const theoreticalSlope = -((2.302585093 * R * T) / F) * 1000; // negative mV/pH (~ -59.16 at 25 C)

  // Fit slope across pH 4.00, 7.00, 10.01
  const phs = [4.0, 7.0, 10.01];
  const mvs = [params.mvAtPh4, params.mvAtPh7, params.mvAtPh10];
  const meanPh = phs.reduce((a, b) => a + b, 0) / 3;
  const meanMv = mvs.reduce((a, b) => a + b, 0) / 3;
  let num = 0;
  let den = 0;
  for (let i = 0; i < 3; i++) {
    num += (phs[i] - meanPh) * (mvs[i] - meanMv);
    den += (phs[i] - meanPh) * (phs[i] - meanPh);
  }
  const measSlope = den > 1e-9 ? num / den : theoreticalSlope;
  const intercept = meanMv - measSlope * meanPh;
  const slopeEff = (measSlope / theoreticalSlope) * 100;
  const samplePh =
    Math.abs(measSlope) > 1e-6 ? clamp((params.sampleMv - intercept) / measSlope, 0, 14) : 7;

  return {
    nernstSlopeMvPerPh: theoreticalSlope,
    measuredSlopeMvPerPh: measSlope,
    slopeEfficiencyPct: slopeEff,
    asymmetryOffsetMv: params.mvAtPh7,
    samplePh,
    electrodeOk: slopeEff >= 95 && slopeEff <= 105 && Math.abs(params.mvAtPh7) <= 30,
  };
}

export interface ConductivityResult {
  ec25uScm: number;
  tdsMgL: number;
  salinityPpt: number;
  ionicStrengthMmolL: number;
}

export function calculateConductivity(params: {
  measuredEcUsCm: number;
  tempC: number;
  tempCoeffPctPerC?: number; // typically 2.0%/C
  tdsFactor?: number; // typically 0.65
}): ConductivityResult {
  const alpha = (params.tempCoeffPctPerC ?? 2.0) / 100;
  const denom = Math.max(0.2, 1 + alpha * (params.tempC - 25));
  const ec25 = Math.max(0, params.measuredEcUsCm) / denom;
  const k = clamp(params.tdsFactor ?? 0.65, 0.45, 0.85);
  return {
    ec25uScm: ec25,
    tdsMgL: ec25 * k,
    salinityPpt: ec25 * 0.0005,
    ionicStrengthMmolL: 0.016 * ec25,
  };
}

export interface EdtaTitrationAnalysis {
  volumesMl: number[];
  pMgCurve: number[];
  equivalenceVolMl: number;
  totalHardnessMgLAsCaCO3: number;
  caHardnessMgLAsCaCO3: number;
  mgHardnessMgLAsCaCO3: number;
  indicatorColor: string;
  indicatorStage: string;
  classification: 'Soft' | 'Moderately Hard' | 'Hard' | 'Very Hard';
}

export function analyzeEdtaTitration(params: {
  sampleVolumeMl: number;
  edtaMolarity: number; // e.g., 0.0100 M
  totalEdtaUsedMl: number;
  caEdtaUsedMl: number; // Murexide pH 12 titration
  buretteCurrentMl: number;
}): EdtaTitrationAnalysis {
  const vSample = Math.max(1, params.sampleVolumeMl);
  const mEdta = Math.max(1e-5, params.edtaMolarity);
  const vEq = Math.max(0.1, params.totalEdtaUsedMl);
  const vCa = clamp(params.caEdtaUsedMl, 0, vEq);

  const vMax = Math.max(25, Math.ceil(vEq * 1.5));
  const volumesMl = linspace(0, vMax, 121);
  // Complexometric pM = -log10([M2+]) curve with K_eff ~ 10^8.7 at pH 10 NH3 buffer
  const totalMoles = mEdta * vEq * 1e-3;
  const pMgCurve = volumesMl.map((v) => {
    const edtaMoles = mEdta * v * 1e-3;
    const totalVolL = (vSample + v) * 1e-3;
    if (v < vEq - 0.05) {
      const freeM = Math.max(1e-9, (totalMoles - edtaMoles) / totalVolL);
      return -Math.log10(freeM);
    } else if (Math.abs(v - vEq) <= 0.05) {
      return 5.9;
    }
    const excessEdta = Math.max(1e-9, (edtaMoles - totalMoles) / totalVolL);
    const complexM = totalMoles / totalVolL;
    const keff = 5e8;
    const freeM = Math.max(1e-12, complexM / (keff * excessEdta));
    return clamp(-Math.log10(freeM), 2, 11);
  });

  // Hardness (mg/L CaCO3) = (V_EDTA * M_EDTA * 100.087 * 1000) / V_sample
  const totalHardness = (vEq * mEdta * 100087) / vSample;
  const caHardness = (vCa * mEdta * 100087) / vSample;
  const mgHardness = Math.max(0, totalHardness - caHardness);

  let indicatorColor = '#e11d48'; // Wine-red (Mg-EBT complex)
  let indicatorStage = 'Wine-Red (Uncomplexed Mg-EBT Indicator)';
  if (params.buretteCurrentMl >= vEq + 0.15) {
    indicatorColor = '#0284c7'; // Sky-blue free EBT
    indicatorStage = 'Sky-Blue (Endpoint Reached: Free EBT)';
  } else if (params.buretteCurrentMl >= vEq - 0.35) {
    indicatorColor = '#9333ea'; // Violet transition
    indicatorStage = 'Purple-Violet Transition (Near Endpoint)';
  }

  let classification: EdtaTitrationAnalysis['classification'] = 'Soft';
  if (totalHardness > 180) classification = 'Very Hard';
  else if (totalHardness > 120) classification = 'Hard';
  else if (totalHardness > 60) classification = 'Moderately Hard';

  return {
    volumesMl,
    pMgCurve,
    equivalenceVolMl: vEq,
    totalHardnessMgLAsCaCO3: totalHardness,
    caHardnessMgLAsCaCO3: caHardness,
    mgHardnessMgLAsCaCO3: mgHardness,
    indicatorColor,
    indicatorStage,
    classification,
  };
}

export interface AlkalinityResult {
  pAlkalinityMgL: number;
  mTotalAlkalinityMgL: number;
  hydroxideMgL: number;
  carbonateMgL: number;
  bicarbonateMgL: number;
  dominantSpecies: string;
}

export function analyzeAlkalinity(params: {
  sampleVolumeMl: number;
  acidNormality: number; // e.g., 0.02 N H2SO4
  pVolumeMl: number; // Phenolphthalein endpoint (pH 8.3)
  mAdditionalVolumeMl: number; // Additional acid from P to Methyl Orange (pH 4.5)
}): AlkalinityResult {
  const vSample = Math.max(1, params.sampleVolumeMl);
  const N = Math.max(1e-5, params.acidNormality);
  const vp = Math.max(0, params.pVolumeMl);
  const vt = vp + Math.max(0, params.mAdditionalVolumeMl);

  const P = (vp * N * 50000) / vSample;
  const T = (vt * N * 50000) / vSample;

  let oh = 0;
  let co3 = 0;
  let hco3 = 0;
  let dominantSpecies = 'Bicarbonate (HCO3-) only';

  if (P <= 1e-6) {
    hco3 = T;
    dominantSpecies = 'Bicarbonate (HCO3-) only';
  } else if (P < 0.5 * T - 1e-6) {
    co3 = 2 * P;
    hco3 = T - 2 * P;
    dominantSpecies = 'Carbonate (CO3^2-) + Bicarbonate (HCO3-)';
  } else if (Math.abs(P - 0.5 * T) <= 0.5) {
    co3 = 2 * P;
    dominantSpecies = 'Carbonate (CO3^2-) only';
  } else if (P < T - 1e-6) {
    oh = 2 * P - T;
    co3 = 2 * (T - P);
    dominantSpecies = 'Hydroxide (OH-) + Carbonate (CO3^2-)';
  } else {
    oh = T;
    dominantSpecies = 'Hydroxide (OH-) only';
  }

  return {
    pAlkalinityMgL: P,
    mTotalAlkalinityMgL: T,
    hydroxideMgL: Math.max(0, oh),
    carbonateMgL: Math.max(0, co3),
    bicarbonateMgL: Math.max(0, hco3),
    dominantSpecies,
  };
}

export interface QcCheckResult {
  rpdPercent: number;
  rpdPass: boolean;
  spikeRecoveryPercent: number;
  spikePass: boolean;
}

export function evaluateWetLabQc(params: {
  duplicate1: number;
  duplicate2: number;
  unspikedSample: number;
  spikedSample: number;
  spikeAdded: number;
}): QcCheckResult {
  const avg = 0.5 * (params.duplicate1 + params.duplicate2);
  const rpd = avg > 1e-9 ? (Math.abs(params.duplicate1 - params.duplicate2) / avg) * 100 : 0;
  const rec =
    params.spikeAdded > 1e-9
      ? ((params.spikedSample - params.unspikedSample) / params.spikeAdded) * 100
      : 100;
  return {
    rpdPercent: rpd,
    rpdPass: rpd <= 10,
    spikeRecoveryPercent: rec,
    spikePass: rec >= 85 && rec <= 115,
  };
}
