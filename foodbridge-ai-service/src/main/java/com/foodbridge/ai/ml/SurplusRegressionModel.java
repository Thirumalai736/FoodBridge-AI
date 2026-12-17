package com.foodbridge.ai.ml;

import com.foodbridge.ai.dto.AiPredictionDTOs.ModelMetricsDTO;
import com.foodbridge.ai.entity.TrainingOutcome;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import smile.data.DataFrame;
import smile.data.formula.Formula;
import smile.regression.LinearModel;
import smile.regression.RidgeRegression;

import java.time.LocalDateTime;
import java.util.*;

/**
 * Surplus ML Model implementing Smile ML 3.0.2 Ridge Regression.
 * Demonstrates transparent data provenance:
 * - Boots in DEMO_BOOTSTRAP using SYNTHETIC_DEMO_DATA with DEMO_METRICS.
 * - Transitions to TRAINED_REAL_DATA only when >= 50 real persistent outcomes are trained with strict train/val/test separation.
 */
@Component
public class SurplusRegressionModel {

    private static final Logger log = LoggerFactory.getLogger(SurplusRegressionModel.class);
    public static final String MODEL_VERSION = "FB-SMILE-SURPLUS-v2.0";

    public static final String[] FEATURE_NAMES = new String[]{
            "quantityPreparedKg",
            "guestCount",
            "eventType_WEDDING",
            "eventType_CORPORATE",
            "eventType_COLLEGE_FEST",
            "eventType_RELIGIOUS",
            "eventType_BIRTHDAY",
            "mealType_DINNER",
            "isWeekend"
    };

    public static final String[] DATASET_COLUMNS = new String[]{
            "surplusKg",
            "quantityPreparedKg",
            "guestCount",
            "eventType_WEDDING",
            "eventType_CORPORATE",
            "eventType_COLLEGE_FEST",
            "eventType_RELIGIOUS",
            "eventType_BIRTHDAY",
            "mealType_DINNER",
            "isWeekend"
    };

    private LinearModel smileModel;
    private ModelMetricsDTO currentMetrics;
    private String modelStatus = "DEMO_BOOTSTRAP";
    private String modelSource = "SYNTHETIC_DEMO_DATA";
    private String metricsType = "DEMO_METRICS";

    public SurplusRegressionModel() {
        trainBootstrapModel();
    }

    /**
     * Initializes demo model using synthetic baseline demonstration data.
     * Explicitly labelled as DEMO_BOOTSTRAP / SYNTHETIC_DEMO_DATA.
     */
    public synchronized void trainBootstrapModel() {
        log.info("Initializing surplus ML model with synthetic demonstration data (DEMO_BOOTSTRAP)");

        List<double[]> allX = new ArrayList<>();
        List<Double> allY = new ArrayList<>();

        // Generate synthetic baseline demonstration distribution (600 samples)
        Random rng = new Random(42);
        for (int i = 0; i < 600; i++) {
            double prepQty = 20.0 + rng.nextDouble() * 280.0; // 20 - 300 kg
            int guests = (int) Math.round(prepQty * (2.2 + rng.nextDouble() * 1.3));

            int eventTypeIdx = rng.nextInt(6);
            double isWedding = eventTypeIdx == 0 ? 1.0 : 0.0;
            double isCorporate = eventTypeIdx == 1 ? 1.0 : 0.0;
            double isCollegeFest = eventTypeIdx == 2 ? 1.0 : 0.0;
            double isReligious = eventTypeIdx == 3 ? 1.0 : 0.0;
            double isBirthday = eventTypeIdx == 4 ? 1.0 : 0.0;

            double isDinner = rng.nextBoolean() ? 1.0 : 0.0;
            double isWeekend = rng.nextDouble() < 0.4 ? 1.0 : 0.0;

            double baseRate = 0.14 + (isWedding * 0.08) + (isCorporate * 0.03) + (isCollegeFest * 0.02)
                    - (isReligious * 0.02) + (isDinner * 0.02) + (isWeekend * 0.03);
            double noise = (rng.nextDouble() - 0.5) * 0.03;
            double actualSurplus = Math.max(1.0, prepQty * (baseRate + noise));

            allX.add(new double[]{prepQty, guests, isWedding, isCorporate, isCollegeFest, isReligious, isBirthday, isDinner, isWeekend});
            allY.add(actualSurplus);
        }

        fitAndEvaluate(allX, allY, "DEMO_BOOTSTRAP", "SYNTHETIC_DEMO_DATA", "DEMO_METRICS");
    }

    /**
     * Trains model on persistent real completed outcomes (requires >= 50 records).
     */
    public synchronized ModelMetricsDTO trainOnRealData(List<TrainingOutcome> outcomes) {
        if (outcomes == null || outcomes.size() < 50) {
            throw new IllegalArgumentException("Minimum 50 real completed outcomes required for retraining. Provided: " + (outcomes != null ? outcomes.size() : 0));
        }

        List<double[]> allX = new ArrayList<>();
        List<Double> allY = new ArrayList<>();

        for (TrainingOutcome o : outcomes) {
            double[] vec = extractFeatureVector(
                    o.getPreparedQuantityKg(),
                    o.getExpectedAttendees(),
                    o.getEventType(),
                    o.getMealType(),
                    o.getDayOfWeek()
            );
            allX.add(vec);
            allY.add(Math.max(0.1, o.getActualLeftoverKg()));
        }

        fitAndEvaluate(allX, allY, "TRAINED_REAL_DATA", "REAL_COMPLETED_OUTCOMES", "TEST_SET_EVALUATION");
        return this.currentMetrics;
    }

    /**
     * Splits data into 70% Train, 15% Validation, and 15% Test.
     * Fits Smile ML Ridge Regression on Train, evaluates MAE, RMSE, and R2 on untouched Test.
     */
    private void fitAndEvaluate(List<double[]> xData, List<Double> yData, String targetStatus, String targetSource, String targetMetricsType) {
        int total = xData.size();
        if (total < 10) {
            this.modelStatus = "INSUFFICIENT_REAL_DATA";
            return;
        }

        // Deterministic split for reproducibility
        List<Integer> indices = new ArrayList<>();
        for (int i = 0; i < total; i++) indices.add(i);
        Collections.shuffle(indices, new Random(42));

        int trainSize = (int) Math.round(total * 0.70);
        int valSize = (int) Math.round(total * 0.15);
        int testSize = total - trainSize - valSize;

        List<Integer> trainIndices = indices.subList(0, trainSize);
        List<Integer> valIndices = indices.subList(trainSize, trainSize + valSize);
        List<Integer> testIndices = indices.subList(trainSize + valSize, total);

        // Build Train DataFrame for Smile ML
        double[][] trainMatrix = new double[trainSize][DATASET_COLUMNS.length];
        for (int i = 0; i < trainSize; i++) {
            int idx = trainIndices.get(i);
            trainMatrix[i][0] = yData.get(idx); // Target: surplusKg
            double[] feats = xData.get(idx);
            System.arraycopy(feats, 0, trainMatrix[i], 1, feats.length);
        }
        // Ensure no predictor column has zero variance (Smile requirement for RidgeRegression)
        for (int c = 1; c < DATASET_COLUMNS.length; c++) {
            double min = trainMatrix[0][c];
            double max = trainMatrix[0][c];
            for (int r = 1; r < trainSize; r++) {
                if (trainMatrix[r][c] < min) min = trainMatrix[r][c];
                if (trainMatrix[r][c] > max) max = trainMatrix[r][c];
            }
            if (Math.abs(max - min) < 1e-6) {
                // Add negligible epsilon to prevent collinear/constant singularity in Smile
                trainMatrix[0][c] += 1e-5;
            }
        }

        DataFrame trainDf = DataFrame.of(trainMatrix, DATASET_COLUMNS);

        // Fit Smile Ridge Regression
        Formula formula = Formula.lhs("surplusKg");
        double[] candidateLambdas = new double[]{0.01, 0.05, 0.1, 0.5, 1.0, 5.0};
        double bestLambda = 0.1;
        double bestValMse = Double.MAX_VALUE;

        // Tune lambda on validation set
        for (double lambda : candidateLambdas) {
            try {
                LinearModel tempModel = RidgeRegression.fit(formula, trainDf, lambda);
                double valMseSum = 0;
                for (int idx : valIndices) {
                    double pred = tempModel.predict(xData.get(idx));
                    double diff = yData.get(idx) - pred;
                    valMseSum += diff * diff;
                }
                double valMse = valMseSum / valSize;
                if (valMse < bestValMse) {
                    bestValMse = valMse;
                    bestLambda = lambda;
                }
            } catch (Exception e) {
                log.debug("Smile regression lambda tuning notice for lambda {}: {}", lambda, e.getMessage());
            }
        }

        // Fit final model on train set with optimal lambda
        LinearModel fittedSmileModel = RidgeRegression.fit(formula, trainDf, bestLambda);
        this.smileModel = fittedSmileModel;
        this.modelStatus = targetStatus;
        this.modelSource = targetSource;
        this.metricsType = targetMetricsType;

        // Evaluate ONLY on untouched test set
        double ssTot = 0.0;
        double ssRes = 0.0;
        double absErrSum = 0.0;

        double testYMean = 0.0;
        for (int idx : testIndices) testYMean += yData.get(idx);
        testYMean /= testSize;

        for (int idx : testIndices) {
            double actual = yData.get(idx);
            double predicted = fittedSmileModel.predict(xData.get(idx));
            double err = actual - predicted;
            absErrSum += Math.abs(err);
            ssRes += err * err;
            double dev = actual - testYMean;
            ssTot += dev * dev;
        }

        double rSquared = 1.0 - (ssRes / (ssTot > 0 ? ssTot : 1.0));
        double mae = absErrSum / testSize;
        double rmse = Math.sqrt(ssRes / testSize);

        // Map feature coefficients from Smile LinearModel
        Map<String, Double> coeffMap = new LinkedHashMap<>();
        double[] smileWeights = fittedSmileModel.coefficients();
        for (int j = 0; j < FEATURE_NAMES.length && j < smileWeights.length; j++) {
            coeffMap.put(FEATURE_NAMES[j], Math.round(smileWeights[j] * 1000.0) / 1000.0);
        }

        ModelMetricsDTO metrics = new ModelMetricsDTO();
        metrics.setModelVersion(MODEL_VERSION);
        metrics.setModelStatus(this.modelStatus);
        metrics.setModelSource(this.modelSource);
        metrics.setMetricsType(this.metricsType);
        metrics.setAlgorithm("SMILE_RIDGE_REGRESSION");
        metrics.setRSquared(Math.round(rSquared * 1000.0) / 1000.0);
        metrics.setMaeKg(Math.round(mae * 100.0) / 100.0);
        metrics.setRmseKg(Math.round(rmse * 100.0) / 100.0);
        metrics.setTrainingSampleSize(trainSize);
        metrics.setValidationSampleSize(valSize);
        metrics.setTestSampleSize(testSize);
        metrics.setTrainedAt(LocalDateTime.now());
        metrics.setFeaturesUsed(List.of(FEATURE_NAMES));
        metrics.setFeatureCoefficients(coeffMap);
        metrics.setIntercept(Math.round(fittedSmileModel.intercept() * 1000.0) / 1000.0);

        this.currentMetrics = metrics;

        log.info("Smile ML Ridge Regression fitted: status={}, source={}, lambda={}, Test R2={}, Test MAE={} kg, Test RMSE={} kg (train={}, val={}, test={})",
                this.modelStatus, this.modelSource, bestLambda, metrics.getRSquared(), metrics.getMaeKg(), metrics.getRmseKg(), trainSize, valSize, testSize);
    }

    public double[] extractFeatureVector(double qty, int guests, String eventType, String mealType, String dayOfWeek) {
        String et = (eventType != null ? eventType.trim().toUpperCase() : "OTHER");
        String mt = (mealType != null ? mealType.trim().toUpperCase() : "LUNCH");
        String dow = (dayOfWeek != null ? dayOfWeek.trim().toUpperCase() : "MONDAY");

        boolean isWedding = "WEDDING".equals(et);
        boolean isCorporate = "CORPORATE".equals(et);
        boolean isCollegeFest = "COLLEGE_FEST".equals(et);
        boolean isReligious = "RELIGIOUS".equals(et);
        boolean isBirthday = "BIRTHDAY".equals(et);
        boolean isDinner = "DINNER".equals(mt);
        boolean isWeekend = dow.contains("SAT") || dow.contains("SUN") || dow.contains("FRI");

        return new double[]{
                qty,
                guests,
                isWedding ? 1.0 : 0.0,
                isCorporate ? 1.0 : 0.0,
                isCollegeFest ? 1.0 : 0.0,
                isReligious ? 1.0 : 0.0,
                isBirthday ? 1.0 : 0.0,
                isDinner ? 1.0 : 0.0,
                isWeekend ? 1.0 : 0.0
        };
    }

    public double predictVector(double[] featureVector) {
        if (smileModel != null) {
            double pred = smileModel.predict(featureVector);
            return Math.max(0.5, pred);
        }
        // Fallback heuristic if model not loaded
        return Math.max(0.5, featureVector[0] * 0.15);
    }

    public ModelMetricsDTO getCurrentMetrics() { return currentMetrics; }
    public String getModelStatus() { return modelStatus; }
    public String getModelSource() { return modelSource; }
    public String getMetricsType() { return metricsType; }
    public LinearModel getSmileModel() { return smileModel; }
}
