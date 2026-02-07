

const axios = require('axios');
const math = require('mathjs');

class WTXLiteAlgorithm {
    constructor() {
        this.apiUrl = "https://wtx.tele68.com/v1/tx/lite-sessions";
        this.sessionHistory = [];
        this.analysisCache = {};
        this.cacheTime = 5000;
        this.lastUpdate = null;
    }

    // 🎯 THUẬT TOÁN CHÍNH
    async analyzeWTXLitePattern() {
        try {
            // 1. Lấy dữ liệu
            const rawData = await this.fetchRealTimeData();
            if (!rawData || !rawData.list) {
                return this.generateFallbackAnalysis();
            }

            this.sessionHistory = rawData.list;
            const stats = rawData.typeStat || { TAI: 0, XIU: 0 };

            // 2. Phân tích 6 tầng
            const analyses = {
                layer1: this.analyzeStatisticalDominance(stats),
                layer2: this.analyzeDiceValuePatterns(this.sessionHistory),
                layer3: this.analyzePointDistribution(this.sessionHistory),
                layer4: this.analyzeSequentialPatterns(this.sessionHistory),
                layer5: this.analyzeTimeBasedTrends(this.sessionHistory),
                layer6: this.analyzeDeviationFromMean(this.sessionHistory)
            };

            // 3. Tổng hợp
            const finalPrediction = this.weightedConsensus(analyses);
            const confidence = this.calculateDynamicConfidence(analyses, finalPrediction);

            return {
                success: true,
                timestamp: new Date().toISOString(),
                prediction: finalPrediction,
                confidence: `${confidence}%`,
                strength: this.getStrengthLevel(confidence),
                algorithm_used: "WTX_LITE_MULTI_LAYER_v3.0",
                
                detailed_analysis: {
                    session_count: this.sessionHistory.length,
                    current_stats: {
                        TAI: stats.TAI || 0,
                        XIU: stats.XIU || 0,
                        tai_percentage: ((stats.TAI || 0) / this.sessionHistory.length * 100).toFixed(2),
                        xiu_percentage: ((stats.XIU || 0) / this.sessionHistory.length * 100).toFixed(2)
                    },
                    last_5_sessions: this.sessionHistory.slice(0, 5).map(s => ({
                        id: s.id,
                        dices: s.dices,
                        point: s.point,
                        result: s.resultTruyenThong
                    }))
                },
                
                trading_signal: this.generateTradingSignal(finalPrediction, confidence),
                next_expected: this.predictNextSession(this.sessionHistory),
                risk_assessment: this.assessRiskLevel(this.sessionHistory)
            };

        } catch (error) {
            console.error("❌ Lỗi thuật toán:", error);
            return this.generateFallbackAnalysis();
        }
    }

    // 📊 THUẬT TOÁN 1: PHÂN TÍCH THỐNG KÊ
    analyzeStatisticalDominance(stats) {
        const total = (stats.TAI || 0) + (stats.XIU || 0);
        if (total === 0) return { prediction: null, weight: 0, reason: "Không đủ dữ liệu" };

        const taiPercent = (stats.TAI || 0) / total * 100;
        const xiuPercent = (stats.XIU || 0) / total * 100;
        const deviation = Math.max(Math.abs(taiPercent - 50), Math.abs(xiuPercent - 50));
        
        if (deviation > 15) {
            const dominant = taiPercent > 50 ? 'TAI' : 'XIU';
            const prediction = dominant === 'TAI' ? 'XIU' : 'TAI';
            const confidence = Math.min(85, 60 + deviation);
            
            return {
                prediction: prediction,
                weight: 4.2,
                reason: `Ưu thế ${dominant} ${dominant === 'TAI' ? taiPercent.toFixed(1) : xiuPercent.toFixed(1)}% → Điều chỉnh`,
                confidence: confidence
            };
        }
        
        const recentTrend = this.calculateRecentTrend(this.sessionHistory.slice(0, 10));
        return {
            prediction: recentTrend > 0 ? 'XIU' : 'TAI',
            weight: 2.8,
            reason: `Cân bằng (Tài:${taiPercent.toFixed(1)}%, Xỉu:${xiuPercent.toFixed(1)}%)`,
            confidence: 65
        };
    }

    // 🎲 THUẬT TOÁN 2: PHÂN TÍCH XÚC XẮC
    analyzeDiceValuePatterns(sessions) {
        if (sessions.length < 8) return { prediction: null, weight: 0, reason: "Không đủ dữ liệu" };

        const lastSession = sessions[0];
        const dices = lastSession.dices;
        const sum = lastSession.point;
        
        // Phát hiện pattern
        const patterns = {
            triple: dices[0] === dices[1] && dices[1] === dices[2],
            pair: dices[0] === dices[1] || dices[1] === dices[2] || dices[0] === dices[2],
            allHigh: dices.every(d => d >= 4),
            allLow: dices.every(d => d <= 3)
        };

        let prediction = null;
        let reason = '';
        let weight = 3.5;
        let confidence = 70;

        if (patterns.triple) {
            prediction = sum > 10.5 ? 'XIU' : 'TAI';
            reason = `BÃO ${dices[0]} (${dices.join(',')}) tổng ${sum} → Đảo chiều`;
            confidence = 75;
            weight = 4.0;
        }
        else if (patterns.pair) {
            const pairValue = dices.find((val, idx, arr) => arr.indexOf(val) !== idx);
            prediction = pairValue >= 4 ? 'XIU' : 'TAI';
            reason = `CẶP ${pairValue} (${dices.join(',')})`;
            confidence = 72;
            weight = 3.8;
        }
        else if (patterns.allHigh) {
            prediction = 'XIU';
            reason = `3 CON CAO (${dices.join(',')}) tổng ${sum}`;
            confidence = 73;
            weight = 3.7;
        }
        else if (patterns.allLow) {
            prediction = 'TAI';
            reason = `3 CON THẤP (${dices.join(',')}) tổng ${sum}`;
            confidence = 73;
            weight = 3.7;
        }
        else if (sum <= 6) {
            prediction = 'TAI';
            reason = `TỔNG RẤT THẤP (${sum})`;
            confidence = 78;
            weight = 4.1;
        }
        else if (sum >= 15) {
            prediction = 'XIU';
            reason = `TỔNG RẤT CAO (${sum})`;
            confidence = 78;
            weight = 4.1;
        }
        else {
            const diceAvg = dices.reduce((a,b) => a + b, 0) / 3;
            prediction = diceAvg > 3.5 ? 'XIU' : 'TAI';
            reason = `TRUNG BÌNH XÚC XẮC: ${diceAvg.toFixed(2)}`;
            confidence = 65;
            weight = 3.0;
        }

        return { prediction, weight, reason, confidence };
    }

    // 📈 THUẬT TOÁN 3: PHÂN BỐ ĐIỂM
    analyzePointDistribution(sessions) {
        if (sessions.length < 10) return { prediction: null, weight: 0, reason: "Không đủ dữ liệu" };

        const points = sessions.slice(0, 15).map(s => s.point);
        const mean = points.reduce((a,b) => a + b, 0) / points.length;
        const variance = points.reduce((a,b) => a + Math.pow(b - mean, 2), 0) / points.length;
        const stdDev = Math.sqrt(variance);
        const skewness = this.calculateSkewness(points);
        
        let prediction = null;
        let reason = '';
        let weight = 3.2;
        let confidence = 0;

        if (Math.abs(skewness) > 0.8) {
            prediction = skewness > 0 ? 'XIU' : 'TAI';
            confidence = Math.min(80, 65 + Math.abs(skewness) * 10);
            reason = `Phân bố lệch ${skewness > 0 ? 'phải' : 'trái'} (${skewness.toFixed(2)})`;
            weight = 3.8;
        }
        else if (stdDev < 2.5) {
            const lastPoint = points[0];
            prediction = lastPoint > mean ? 'XIU' : 'TAI';
            confidence = 72;
            reason = `Biến động thấp (σ=${stdDev.toFixed(2)})`;
            weight = 3.5;
        }
        else {
            const recentTrend = this.calculateRecentTrend(sessions.slice(0, 8));
            prediction = recentTrend > 0 ? 'XIU' : 'TAI';
            confidence = 60;
            reason = `Phân bố không đều`;
            weight = 2.5;
        }

        return { prediction, weight, reason, confidence };
    }

    // 🔄 THUẬT TOÁN 4: MẪU TUẦN TỰ
    analyzeSequentialPatterns(sessions) {
        if (sessions.length < 12) return { prediction: null, weight: 0, reason: "Không đủ dữ liệu" };

        const sequence = sessions.slice(0, 12).map(s => s.resultTruyenThong === 'TAI' ? 'T' : 'X');
        const seqStr = sequence.join('');
        
        let prediction = null;
        let reason = '';
        let weight = 3.0;
        let confidence = 0;

        // Tìm pattern lặp
        for (let patternLen = 2; patternLen <= 4; patternLen++) {
            if (seqStr.length >= patternLen * 3) {
                for (let i = 0; i <= seqStr.length - patternLen * 2; i++) {
                    const pattern1 = seqStr.substr(i, patternLen);
                    const pattern2 = seqStr.substr(i + patternLen, patternLen);
                    
                    if (pattern1 === pattern2) {
                        const nextChar = pattern1[0];
                        prediction = nextChar === 'T' ? 'TAI' : 'XIU';
                        confidence = 75;
                        reason = `Pattern lặp "${pattern1}"`;
                        weight = 4.0;
                        return { prediction, weight, reason, confidence };
                    }
                }
            }
        }

        // Phân tích Markov
        const markovPrediction = this.markovChainAnalysis(sequence);
        if (markovPrediction) {
            prediction = markovPrediction.prediction;
            confidence = markovPrediction.confidence;
            reason = `Markov: ${markovPrediction.reason}`;
            weight = 3.5;
        } else {
            // Chuỗi liên tiếp
            const lastResult = sequence[0];
            let streak = 1;
            for (let i = 1; i < sequence.length; i++) {
                if (sequence[i] === lastResult) streak++;
                else break;
            }
            
            if (streak >= 3) {
                prediction = lastResult === 'T' ? 'XIU' : 'TAI';
                confidence = Math.min(80, 60 + streak * 5);
                reason = `Chuỗi ${streak} ${lastResult === 'T' ? 'Tài' : 'Xỉu'} liên tiếp`;
                weight = 3.8;
            } else {
                const tCount = sequence.filter(c => c === 'T').length;
                const xCount = sequence.length - tCount;
                prediction = tCount > xCount ? 'XIU' : 'TAI';
                confidence = 55;
                reason = `Cân bằng (${tCount}T/${xCount}X)`;
                weight = 2.0;
            }
        }

        return { prediction, weight, reason, confidence };
    }

    // ⏰ THUẬT TOÁN 5: XU HƯỚNG THỜI GIAN
    analyzeTimeBasedTrends(sessions) {
        if (sessions.length < 20) return { prediction: null, weight: 0, reason: "Không đủ dữ liệu" };

        const now = new Date();
        const hour = now.getHours();
        
        let timeSegment = '';
        if (hour >= 22 || hour < 4) timeSegment = 'ĐÊM_KHUYA';
        else if (hour >= 4 && hour < 10) timeSegment = 'SÁNG_SỚM';
        else if (hour >= 10 && hour < 14) timeSegment = 'TRƯA';
        else if (hour >= 14 && hour < 18) timeSegment = 'CHIỀU';
        else timeSegment = 'TỐI';

        const hourPatterns = {
            'ĐÊM_KHUYA': { bias: 'TAI', confidence: 68 },
            'SÁNG_SỚM': { bias: 'XIU', confidence: 65 },
            'TRƯA': { bias: 'BALANCED', confidence: 50 },
            'CHIỀU': { bias: 'TAI', confidence: 62 },
            'TỐI': { bias: 'XIU', confidence: 66 }
        };

        const pattern = hourPatterns[timeSegment] || { bias: 'BALANCED', confidence: 50 };
        const recentSessions = sessions.slice(0, 8);
        const recentTai = recentSessions.filter(s => s.resultTruyenThong === 'TAI').length;
        const recentXiu = recentSessions.length - recentTai;

        let prediction = null;
        let reason = `Giờ ${timeSegment}`;
        let weight = 2.5;
        let confidence = pattern.confidence;

        if (pattern.bias !== 'BALANCED') {
            prediction = pattern.bias;
            
            if ((pattern.bias === 'TAI' && recentTai > recentXiu * 1.5) ||
                (pattern.bias === 'XIU' && recentXiu > recentTai * 1.5)) {
                prediction = pattern.bias === 'TAI' ? 'XIU' : 'TAI';
                confidence = Math.min(75, pattern.confidence + 10);
                reason += ` + Điều chỉnh (${recentTai}T/${recentXiu}X)`;
                weight = 3.0;
            }
        } else {
            prediction = recentTai > recentXiu ? 'XIU' : 'TAI';
            confidence = 58;
            reason = `Giờ cân bằng → Theo trend (${recentTai}T/${recentXiu}X)`;
            weight = 2.0;
        }

        return { prediction, weight, reason, confidence };
    }

    // 📐 THUẬT TOÁN 6: ĐỘ LỆCH TRUNG BÌNH
    analyzeDeviationFromMean(sessions) {
        if (sessions.length < 15) return { prediction: null, weight: 0, reason: "Không đủ dữ liệu" };

        const points = sessions.slice(0, 20).map(s => s.point);
        const mean = points.reduce((a,b) => a + b, 0) / points.length;
        const lastPoint = points[0];
        const deviation = Math.abs(lastPoint - mean);
        const normalizedDeviation = deviation / 5.5;
        const regression = this.calculateLinearRegression(points.slice(0, 10));
        
        let prediction = null;
        let reason = '';
        let weight = 3.3;
        let confidence = 0;

        if (normalizedDeviation > 0.7) {
            prediction = lastPoint > mean ? 'XIU' : 'TAI';
            confidence = Math.min(85, 70 + normalizedDeviation * 15);
            reason = `Độ lệch lớn: ${lastPoint} vs mean ${mean.toFixed(2)}`;
            weight = 4.0;
        }
        else if (Math.abs(regression.slope) > 0.3) {
            prediction = regression.slope > 0 ? 'XIU' : 'TAI';
            confidence = Math.min(80, 65 + Math.abs(regression.slope) * 20);
            reason = `Xu hướng hồi quy: slope=${regression.slope.toFixed(3)}`;
            weight = 3.8;
        }
        else {
            const stdDev = Math.sqrt(points.reduce((a,b) => a + Math.pow(b - mean, 2), 0) / points.length);
            const upperBand = mean + stdDev;
            const lowerBand = mean - stdDev;
            
            if (lastPoint > upperBand) {
                prediction = 'XIU';
                confidence = 72;
                reason = `Vượt band trên (${lastPoint} > ${upperBand.toFixed(2)})`;
                weight = 3.5;
            } else if (lastPoint < lowerBand) {
                prediction = 'TAI';
                confidence = 72;
                reason = `Dưới band dưới (${lastPoint} < ${lowerBand.toFixed(2)})`;
                weight = 3.5;
            } else {
                const recentPointsAvg = points.slice(0, 5).reduce((a,b) => a + b, 0) / 5;
                prediction = recentPointsAvg > mean ? 'XIU' : 'TAI';
                confidence = 62;
                reason = `Trong band → Theo TB gần nhất`;
                weight = 2.8;
            }
        }

        return { prediction, weight, reason, confidence };
    }

    // 🎯 HÀM TỔNG HỢP
    weightedConsensus(analyses) {
        const votes = { TAI: 0, XIU: 0 };
        let totalWeight = 0;

        Object.values(analyses).forEach(analysis => {
            if (analysis.prediction && analysis.weight > 0) {
                votes[analysis.prediction] += analysis.weight;
                totalWeight += analysis.weight;
            }
        });

        if (totalWeight === 0) return 'TAI';
        return votes.TAI > votes.XIU ? 'TAI' : 'XIU';
    }

    // 📊 TÍNH ĐỘ TIN CẬY
    calculateDynamicConfidence(analyses, finalPrediction) {
        let totalConfidence = 0;
        let count = 0;
        let agreeingAnalyses = 0;

        Object.values(analyses).forEach(analysis => {
            if (analysis.prediction && analysis.confidence) {
                totalConfidence += analysis.confidence;
                count++;
                if (analysis.prediction === finalPrediction) {
                    agreeingAnalyses++;
                }
            }
        });

        if (count === 0) return 50;
        const avgConfidence = totalConfidence / count;
        const agreementRatio = agreeingAnalyses / count;
        let finalConfidence = avgConfidence * (0.6 + agreementRatio * 0.4);
        return Math.min(90, Math.max(30, Math.round(finalConfidence)));
    }

    // 💰 TẠO TÍN HIỆU
    generateTradingSignal(prediction, confidence) {
        const confidenceNum = parseInt(confidence);
        
        if (confidenceNum >= 75) {
            return {
                action: prediction === 'TAI' ? 'MẠNH TÀI' : 'MẠNH XỈU',
                strength: 'RẤT MẠNH',
                risk: 'THẤP',
                recommendation: 'VÀO LỆNH NGAY',
                stop_loss: '3%',
                take_profit: '8-12%'
            };
        } else if (confidenceNum >= 65) {
            return {
                action: prediction === 'TAI' ? 'CÂN NHẮC TÀI' : 'CÂN NHẮC XỈU',
                strength: 'TRUNG BÌNH',
                risk: 'TRUNG BÌNH',
                recommendation: 'CHỜ XÁC NHẬN THÊM',
                stop_loss: '7%',
                take_profit: '6-9%'
            };
        } else {
            return {
                action: 'QUAN SÁT',
                strength: 'YẾU',
                risk: 'CAO',
                recommendation: 'KHÔNG GIAO DỊCH'
            };
        }
    }

    // 🔮 DỰ ĐOÁN TIẾP
    predictNextSession(sessions) {
        if (sessions.length < 5) return null;

        const diceProbabilities = this.calculateDiceProbabilities(sessions.slice(0, 30));
        const predictedDices = [
            this.weightedRandom(diceProbabilities),
            this.weightedRandom(diceProbabilities),
            this.weightedRandom(diceProbabilities)
        ];
        const predictedSum = predictedDices.reduce((a,b) => a + b, 0);
        
        return {
            predicted_dices: predictedDices,
            predicted_sum: predictedSum,
            predicted_result: predictedSum > 10.5 ? 'TAI' : 'XIU',
            confidence_range: '55-70%'
        };
    }

    // ⚠️ ĐÁNH GIÁ RỦI RO
    assessRiskLevel(sessions) {
        if (sessions.length < 10) return { level: 'UNKNOWN', score: 0, factors: [] };

        let riskScore = 0;
        const factors = [];

        // Biến động
        const points = sessions.slice(0, 15).map(s => s.point);
        const stdDev = Math.sqrt(points.reduce((a,b) => a + Math.pow(b - points.reduce((a,b)=>a+b,0)/points.length, 2), 0) / points.length);
        if (stdDev > 3.5) {
            riskScore += 25;
            factors.push(`Biến động cao (σ=${stdDev.toFixed(2)})`);
        }

        // Chuỗi
        const sequence = sessions.slice(0, 10).map(s => s.resultTruyenThong === 'TAI' ? 'T' : 'X');
        let currentStreak = 1;
        for (let i = 1; i < sequence.length; i++) {
            if (sequence[i] === sequence[0]) currentStreak++;
            else break;
        }
        if (currentStreak >= 4) {
            riskScore += 30;
            factors.push(`Chuỗi ${currentStreak} ${sequence[0] === 'T' ? 'Tài' : 'Xỉu'} liên tiếp`);
        }

        // Phân bố lệch
        const taiCount = sessions.slice(0, 20).filter(s => s.resultTruyenThong === 'TAI').length;
        const imbalance = Math.abs(taiCount - 10) / 10;
        if (imbalance > 0.3) {
            riskScore += 20;
            factors.push(`Phân bố lệch (${taiCount}T/${20-taiCount}X)`);
        }

        // Cực trị
        const recentPoints = sessions.slice(0, 5).map(s => s.point);
        const extremeCount = recentPoints.filter(p => p <= 6 || p >= 15).length;
        if (extremeCount >= 2) {
            riskScore += 25;
            factors.push(`${extremeCount} phiên cự