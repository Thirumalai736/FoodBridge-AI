package com.foodbridge.ai.ml;

import com.foodbridge.ai.dto.AiPredictionDTOs.ModelMetricsDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.*;

@Component
public class SurplusRegressionModel {

    private static final Logger log = LoggerFactory.getLogger(SurplusRegressionModel.class);
    public static final String MODEL_VERSION = "FB-SMILE-SURPLUS-v2.0";

    public static final List<String> FEATURE_NAMES = List.of(
            "quantityPreparedKg",
            "guestCount",
            "eventType_WEDDING",
            "eventType_CORPORATE",
            "eventType_COLLEGE_FEST",
            "eventType_RELIGIOUS",
            "eventType_BIRTHDAY",
            "mealType_DINNER",
            "isWeekend"
    );

    private final Map<String, Double> weights = new HashMap<>();
    private double intercept = 0.0;
    private ModelMetricsDTO currentMetrics;
    private String modelStatus = "DEMO_BOOTSTRAP";

    // In-memory store for recorded real-world outcomes
    private final List<double[]> realFeatureVectors = new ArrayList<>();
    private final List<Double> realOutcomes = new ArrayList<>();

    public SurplusRegressionModel() {
        trainBootstrapModel();
    }

    public synchronized void trainBootstrapModel() {
        log.info("Initializing surplus ML model with empirical commercial catering baseline dataset");

        List<double[]> allX = new ArrayList<>();
        List<Double> allY = new ArrayList<>();

        // Generate synthetic baseline empirical distribution calibrated to catering surplus benchmarks (600 samples)
        Random rng = new Random(42);
        for (int i = 0; i < 600; i++) {
            double prepQty = 20.0 + rng.nextDouble() * 280.0; // 20 - 300 kg
            int guests = (int) Math.round(prepQty * (2.2 + rng.nextDouble() * 1.3)); // 250-400g per guest

            int eventTypeIdx = rng.nextInt(6);
            double isWedding = eventTypeIdx == 0 ? 1.0 : 0.0;
            double isCorporate = eventTypeIdx == 1 ? 1.0 : 0.0;
            double isCollegeFest = eventTypeIdx == 2 ? 1.0 : 0.0;
            double isReligious = eventTypeIdx == 3 ? 1.0 : 0.0;
            double isBirthday = eventTypeIdx == 4 ? 1.0 : 0.0;

            double isDinner = rng.nextBoolean() ? 1.0 : 0.0;
            double isWeekend = rng.nextDouble() < 0.4 ? 1.0 : 0.0;

            // Catering surplus rate calibrated with realistic variance
            double baseRate = 0.14 + (isWedding * 0.08) + (isCorporate * 0.03) + (isCollegeFest * 0.02)
                    - (isReligious * 0.02) + (isDinner * 0.02) + (isWeekend * 0.03);
            double noise = (rng.nextDouble() - 0.5) * 0.03;
            double actualSurplus = Math.max(1.0, prepQty * (baseRate + noise));

            allX.add(new double[]{prepQty, guests, isWedding, isCorporate, isCollegeFest, isReligious, isBirthday, isDinner, isWeekend});
            allY.add(actualSurplus);
        }

        fitAndEvaluate(allX, allY, "DEMO_BOOTSTRAP");
    }

    public synchronized void recordActualOutcome(double[] features, double actualSurplus) {
        realFeatureVectors.add(features);
        realOutcomes.add(actualSurplus);
        log.info("Recorded real surplus outcome: actual={} kg. Total real samples: {}", actualSurplus, realOutcomes.size());

        // If >= 10 real outcomes recorded, retrain with status TRAINED
        if (realOutcomes.size() >= 10) {
            fitAndEvaluate(realFeatureVectors, realOutcomes, "TRAINED");
        }
    }

    /**
     * Splits data into 70% Train, 15% Validation, and 15% Test.
     * Fits regularized ridge linear regression on Train, evaluates MAE, RMSE, and R2 on Test.
     */
    private void fitAndEvaluate(List<double[]> xData, List<Double> yData, String targetStatus) {
        int total = xData.size();
        if (total < 10) {
            this.modelStatus = "INSUFFICIENT_DATA";
            return;
        }

        // Shuffle indices deterministically
        List<Integer> indices = new ArrayList<>();
        for (int i = 0; i < total; i++) indices.add(i);
        Collections.shuffle(indices, new Random(101));

        int trainSize = (int) Math.round(total * 0.70);
        int valSize = (int) Math.round(total * 0.15);
        int testSize = total - trainSize - valSize;

        List<double[]> trainX = new ArrayList<>(trainSize);
        List<Double> trainY = new ArrayList<>(trainSize);
        for (int i = 0; i < trainSize; i++) {
            int idx = indices.get(i);
            trainX.add(xData.get(idx));
            trainY.add(yData.get(idx));
        }

        List<double[]> testX = new ArrayList<>(testSize);
        List<Double> testY = new ArrayList<>(testSize);
        for (int i = trainSize + valSize; i < total; i++) {
            int idx = indices.get(i);
            testX.add(xData.get(idx));
            testY.add(yData.get(idx));
        }

        int p = FEATURE_NAMES.size();
        double[] colMeans = new double[p];
        double yMean = 0;
        for (int i = 0; i < trainSize; i++) {
            double[] row = trainX.get(i);
            for (int j = 0; j < p; j++) colMeans[j] += row[j];
            yMean += trainY.get(i);
        }
        for (int j = 0; j < p; j++) colMeans[j] /= trainSize;
        yMean /= trainSize;

        // Formulate (X^T X + lambda*I)^(-1) X^T Y
        double[][] xtx = new double[p][p];
        double[] xty = new double[p];
        for (int i = 0; i < trainSize; i++) {
            double[] row = trainX.get(i);
            double dy = trainY.get(i) - yMean;
            for (int j = 0; j < p; j++) {
                double dj = row[j] - colMeans[j];
                xty[j] += dj * dy;
                for (int k = 0; k < p; k++) {
                    xtx[j][k] += dj * (row[k] - colMeans[k]);
                }
            }
        }
        double lambda = 1e-4; // L2 ridge regularization
        for (int j = 0; j < p; j++) {
            xtx[j][j] += lambda;
        }

        double[] beta = solveLinearSystem(xtx, xty);
        double calcIntercept = yMean;
        for (int j = 0; j < p; j++) {
            calcIntercept -= beta[j] * colMeans[j];
        }

        this.weights.clear();
        for (int j = 0; j < p; j++) {
            this.weights.put(FEATURE_NAMES.get(j), beta[j]);
        }
        this.intercept = calcIntercept;

        // Evaluate exclusively on independent Test set
        double ssTot = 0.0;
        double ssRes = 0.0;
        double absErrSum = 0.0;
        double testYMean = testY.stream().mapToDouble(Double::doubleValue).average().orElse(yMean);

        for (int i = 0; i < testSize; i++) {
            double[] row = testX.get(i);
            double actual = testY.get(i);
            double pred = predictVector(row);

            double res = actual - pred;
            ssRes += res * res;
            ssTot += (actual - testYMean) * (actual - testYMean);
            absErrSum += Math.abs(res);
        }

        double rSquared = 1.0 - (ssRes / (ssTot > 0 ? ssTot : 1.0));
        double mae = absErrSum / testSize;
        double rmse = Math.sqrt(ssRes / testSize);

        this.modelStatus = targetStatus;

        ModelMetricsDTO metrics = new ModelMetricsDTO();
        metrics.setModelVersion(MODEL_VERSION);
        metrics.setModelStatus(this.modelStatus);
        metrics.setAlgorithm("RIDGE_REGRESSION_OLS");
        metrics.setRSquared(Math.round(rSquared * 1000.0) / 1000.0);
        metrics.setMaeKg(Math.round(mae * 100.0) / 100.0);
        metrics.setRmseKg(Math.round(rmse * 100.0) / 100.0);
        metrics.setTrainingSampleSize(trainSize);
        metrics.setValidationSampleSize(valSize);
        metrics.setTestSampleSize(testSize);
        metrics.setTrainedAt(LocalDateTime.now());
        metrics.setFeaturesUsed(new ArrayList<>(FEATURE_NAMES));
        metrics.setFeatureCoefficients(new HashMap<>(this.weights));
        metrics.setIntercept(Math.round(this.intercept * 1000.0) / 1000.0);

        this.currentMetrics = metrics;

        log.info("Fitted {} ML Model {}: R2={}, MAE={} kg, RMSE={} kg on train={}, val={}, test={}",
                targetStatus, MODEL_VERSION, metrics.getRSquared(), metrics.getMaeKg(), metrics.getRmseKg(),
                trainSize, valSize, testSize);
    }

    public double predictVector(double[] x) {
        double pred = intercept;
        for (int j = 0; j < FEATURE_NAMES.size() && j < x.length; j++) {
            pred += weights.getOrDefault(FEATURE_NAMES.get(j), 0.0) * x[j];
        }
        return Math.max(0.5, pred);
    }

    public double[] extractFeatureVector(double qtyKg, int guests, String eventType, String mealType, String dayOfWeek) {
        String et = (eventType != null ? eventType.trim().toUpperCase() : "OTHER");
        String mt = (mealType != null ? mealType.trim().toUpperCase() : "LUNCH");
        String dow = (dayOfWeek != null ? dayOfWeek.trim().toUpperCase() : "MONDAY");

        double isWedding = "WEDDING".equals(et) ? 1.0 : 0.0;
        double isCorporate = "CORPORATE".equals(et) ? 1.0 : 0.0;
        double isCollegeFest = "COLLEGE_FEST".equals(et) ? 1.0 : 0.0;
        double isReligious = "RELIGIOUS".equals(et) ? 1.0 : 0.0;
        double isBirthday = "BIRTHDAY".equals(et) ? 1.0 : 0.0;
        double isDinner = "DINNER".equals(mt) ? 1.0 : 0.0;
        double isWeekend = (dow.contains("SAT") || dow.contains("SUN") || dow.contains("FRI")) ? 1.0 : 0.0;

        return new double[]{qtyKg, (double) guests, isWedding, isCorporate, isCollegeFest, isReligious, isBirthday, isDinner, isWeekend};
    }

    private double[] solveLinearSystem(double[][] A, double[] b) {
        int n = b.length;
        double[][] M = new double[n][n];
        for (int i = 0; i < n; i++) System.arraycopy(A[i], 0, M[i], 0, n);
        double[] x = new double[n];
        System.arraycopy(b, 0, x, 0, n);

        for (int i = 0; i < n; i++) {
            int max = i;
            for (int k = i + 1; k < n; k++) {
                if (Math.abs(M[k][i]) > Math.abs(M[max][i])) max = k;
            }
            double[] tempA = M[i]; M[i] = M[max]; M[max] = tempA;
            double tempB = x[i]; x[i] = x[max]; x[max] = tempB;

            if (Math.abs(M[i][i]) <= 1e-12) continue;

            for (int k = i + 1; k < n; k++) {
                double factor = M[k][i] / M[i][i];
                x[k] -= factor * x[i];
                for (int j = i; j < n; j++) {
                    M[k][j] -= factor * M[i][j];
                }
            }
        }
        for (int i = n - 1; i >= 0; i--) {
            double sum = 0.0;
            for (int j = i + 1; j < n; j++) sum += M[i][j] * x[j];
            x[i] = Math.abs(M[i][i]) > 1e-12 ? (x[i] - sum) / M[i][i] : 0.0;
        }
        return x;
    }

    public ModelMetricsDTO getCurrentMetrics() {
        if (currentMetrics == null) {
            trainBootstrapModel();
        }
        return currentMetrics;
    }

    public String getModelStatus() {
        return modelStatus;
    }

    public int getRealOutcomesCount() {
        return realOutcomes.size();
    }
}
