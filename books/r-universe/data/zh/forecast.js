/* forecast 9.1.0 說明與範例的中文版，2026-12-31 改寫（Claude 撰寫，待吳榮彬審）。原作者 Rob Hyndman 等人。授權：GPL-3，見 licenses/GPL-3.txt 與 授權.txt */
(window.RV_DATA = window.RV_DATA || {})["zh_forecast"] = {
"pkg": "forecast",
"version": "9.1.0",
"date": "2026-12-31",
"status": "中文導讀由 Claude 撰寫，待吳榮彬審",
"intro": {
"solve": [
"手上有一串照時間排列的數字，例如每月的銷售量、每天的金價，想知道<b>接下來會是多少<\/b>。forecast 就是做這件事的：建立模型、往未來推，並告訴你這個預測有多少把握。",
"它只處理「一條序列自己的過去」，學術上叫單變量時間序列。主要的兩大類方法是<b>指數平滑<\/b>和<b>自動 ARIMA<\/b>。"
],
"when": [
"想畫出時間序列，看看有沒有趨勢和季節。",
"想快速得到一個合理的預測，又不想自己挑模型。",
"想比較幾種方法，看哪一種比較準。",
"資料有缺值或離群值，要先整理。",
"想學時間序列分析，需要一套完整的工具來練習。"
],
"short": {
"page": "forecast.ts",
"code": "WWWusage |> forecast() |> plot()",
"say": "WWWusage 是 R 內建的資料，記錄連上一台網路伺服器的人數，每分鐘一筆，共 100 筆。這一行把資料交給 forecast()，再交給 plot()。黑線是過去，藍線是預測，陰影是預測區間。"
},
"levels": [
"會畫圖、會做最簡單的預測，也會看準不準。只要學過平均數就能開始。",
"正式的模型：指數平滑、分解、迴歸、ARIMA，還有資料清理和模型檢查。學過迴歸會比較順。",
"複雜的季節、長記憶、類神經網路、重抽樣和嚴謹的比較。適合已經會用第二章模型的讀者。"
],
"tip": "原作者也提供了接班的套件 fable，做的事很像，寫法是 tidyverse 風格。"
},
"pages": [
{
"k": "autoplot.ts",
"f": "autoplot",
"lv": 1,
"zh": "把時間序列畫成圖",
"what": "拿到一串時間序列，第一件事就是畫出來看。autoplot() 會自動認得時間軸，用 ggplot2 畫成折線圖；好幾條序列也能一起畫。",
"see": "先畫一條（美國意外死亡人數），再把男、女肺病死亡人數用 cbind() 併起來一起畫。facets = TRUE 是一條一格分開畫。",
"tidy": {
"code": "library(ggplot2)\nautoplot(object = USAccDeaths)\n\nlungDeaths <- cbind(mdeaths, fdeaths)\nautoplot(object = lungDeaths)\nautoplot(object = lungDeaths, facets = TRUE)",
"named": true
}
},
{
"k": "seasonplot",
"f": "ggseasonplot、seasonplot",
"lv": 1,
"zh": "季節圖：每年一條線疊在一起",
"what": "把每一年的資料疊在同一個 1 月到 12 月的軸上，一眼看出哪個月總是高、哪個月總是低。",
"see": "三段畫的是同一份航空旅客資料。比比看 year.labels（標年份）和 continuous = TRUE（顏色由淺到深連續變化）的差別。",
"tidy": {
"code": "ggseasonplot(x = AirPassengers,\n             col = rainbow(n = 12),\n             year.labels = TRUE)\nggseasonplot(x = AirPassengers,\n             year.labels = TRUE,\n             continuous = TRUE)\nseasonplot(x = AirPassengers,\n           col = rainbow(n = 12),\n           year.labels = TRUE)",
"named": true
}
},
{
"k": "ggmonthplot",
"f": "ggsubseriesplot",
"lv": 1,
"zh": "子序列圖：每個月自己一格",
"what": "把所有的 1 月放一格、所有的 2 月放一格……每格畫一條橫線代表那個月的平均。適合看「同一個月，這些年來怎麼變」。",
"see": "先看月資料 AirPassengers，再看季資料 woolyrnq。函式會自己認出一年是 12 格還是 4 格。",
"tidy": {
"code": "ggsubseriesplot(x = AirPassengers)\nggsubseriesplot(x = woolyrnq)",
"named": true
}
},
{
"k": "gglagplot",
"f": "gglagplot、gglagchull",
"lv": 1,
"zh": "落後圖：今天和過去的自己比",
"what": "把序列和它自己往前推幾期的值畫成散布圖。點排成一條斜線，就表示過去的值很能說明現在的值。",
"see": "先看 seasonal = FALSE 前後的差別，再看 lags = 2 怎麼限制只畫前兩期。gglagchull() 用外框代替點。",
"tidy": {
"code": "gglagplot(x = woolyrnq)\ngglagplot(x = woolyrnq, seasonal = FALSE)\n\nlungDeaths <- cbind(mdeaths, fdeaths)\ngglagplot(x = lungDeaths, lags = 2)\ngglagchull(x = lungDeaths, lags = 6)\ngglagchull(x = woolyrnq)",
"named": true
}
},
{
"k": "gghistogram",
"f": "gghistogram",
"lv": 1,
"zh": "直方圖，可以加上曲線",
"what": "畫資料的直方圖，還能加上平滑的密度曲線或常態曲線，常用來看殘差像不像常態。",
"see": "只有一行。add.kde = TRUE 就是加上平滑曲線，拿掉它再執行一次比比看。",
"tidy": {
"code": "gghistogram(x = lynx, add.kde = TRUE)",
"named": true
}
},
{
"k": "Acf",
"f": "Acf、Pacf、Ccf",
"lv": 1,
"zh": "自相關圖",
"what": "算出序列和自己過去各期的相關，並且畫成圖。Pacf() 是偏自相關，Ccf() 是兩條序列之間的交叉相關。",
"see": "前兩行就夠了：同一份酒類銷售量，分別看自相關和偏自相關。每 12 期就突出一根，表示有年度的季節性。後面兩行原作者標了不自動執行，因為要模擬，比較花時間。",
"tidy": {
"code": "Acf(x = wineind)\nPacf(x = wineind)\n## Not run:\ntaperedacf(x = wineind, nsim = 50)\ntaperedpacf(x = wineind, nsim = 50)\n## End(Not run)",
"named": true
}
},
{
"k": "autoplot.acf",
"f": "ggAcf、ggPacf、ggCcf",
"lv": 1,
"zh": "自相關圖的 ggplot2 版",
"what": "和上一頁 Acf() 算的東西一樣，只是用 ggplot2 畫，之後可以自己加標題、換佈景。",
"see": "ggAcf(wineind) 和 Acf(plot = FALSE) 再接 autoplot()，是同一張圖的兩種寫法。",
"tidy": {
"code": "library(ggplot2)\nggAcf(x = wineind)\nwineind |>\n  Acf(plot = FALSE) |>\n  autoplot()\n## Not run:\nwineind |>\n  taperedacf(plot = FALSE) |>\n  autoplot()\nggtaperedacf(x = wineind)\nggtaperedpacf(x = wineind)\n## End(Not run)\nggCcf(x = mdeaths, y = fdeaths)",
"named": true
}
},
{
"k": "tsdisplay",
"f": "tsdisplay、ggtsdisplay",
"lv": 1,
"zh": "三張圖一次看完",
"what": "一次畫出三張圖：時間序列本身、自相關圖，再加一張偏自相關、散布圖或頻譜。看一份新資料時很省事。",
"see": "plot.type 決定第三張是什麼圖；\"scatter\" 就是散布圖。",
"tidy": {
"code": "library(ggplot2)\nggtsdisplay(x = USAccDeaths,\n            plot.type = \"scatter\",\n            theme = theme_bw())\ntsdisplay(x = diff(x = WWWusage))\nggtsdisplay(x = USAccDeaths, plot.type = \"scatter\")",
"named": true
}
},
{
"k": "forecast.mean_model",
"f": "meanf",
"lv": 1,
"zh": "用平均數來預測",
"what": "最單純的預測：未來每一期都猜「過去的平均」。看起來很笨，卻是重要的比較標準，複雜的方法至少要贏過它。",
"see": "meanf(Nile, h = 10) 一行就做完；前面兩行是同一件事拆成「先建模型、再預測」的新寫法。h 是要預測幾期。",
"tidy": {
"code": "fit_nile <- mean_model(y = Nile)\nfit_nile |>\n  forecast(h = 10) |>\n  autoplot()\nnile.fcast <- meanf(y = Nile, h = 10)",
"named": true
}
},
{
"k": "mean_model",
"f": "mean_model",
"lv": 1,
"zh": "平均數模型",
"what": "只建立「平均數模型」這一步，還沒有預測。接上 forecast() 才會得到未來的值。",
"see": "看 |> 怎麼把模型一路傳給 forecast()，再傳給 autoplot()。",
"tidy": {
"code": "fit_nile <- mean_model(y = Nile)\nfit_nile |>\n  forecast(h = 10) |>\n  autoplot()",
"named": true
}
},
{
"k": "forecast.rw_model",
"f": "naive、rwf、snaive",
"lv": 1,
"zh": "用最後一個值來預測",
"what": "naive() 猜未來都等於最後一個值；snaive() 猜等於去年同一季；rwf(drift = TRUE) 再加上平均每期的漲跌。它們也是最常用的比較標準。",
"see": "開頭三種寫法做的是同一件事。接著看加了 drift = TRUE 之後，預測線從水平變成斜的。",
"tidy": {
"code": "# Three ways to do the same thing\ngold_model <- rw_model(y = gold)\ngold_fc1 <- forecast(object = gold_model, h = 50)\ngold_fc2 <- rwf(y = gold, h = 50)\ngold_fc3 <- naive(y = gold, h = 50)\n\n# Plot the forecasts\nautoplot(object = gold_fc1)\n\n# Drift forecasts\nrwf(y = gold, drift = TRUE) |>\n  autoplot()\n\n# Seasonal naive forecasts\nsnaive(y = wineind) |>\n  autoplot()",
"named": true
}
},
{
"k": "rw_model",
"f": "rw_model",
"lv": 1,
"zh": "隨機漫步模型",
"what": "只建立「隨機漫步」模型這一步，和前一頁的 naive()、rwf() 是同一家。隨機漫步的意思是：下一步＝現在的位置＋一個猜不到的變動。",
"see": "先建模型，再預測 50 天。注意預測區間會隨著時間越來越寬。",
"tidy": {
"code": "model <- rw_model(y = gold)\nforecast(object = model, h = 50) |>\n  autoplot()",
"named": true
}
},
{
"k": "forecast.ts",
"f": "forecast",
"lv": 1,
"zh": "全書的主角：預測",
"what": "把時間序列或建好的模型交給它，它就回傳未來的預測值和預測區間。直接給它一條序列也可以，它會自己挑方法。",
"see": "第一行最值得記：資料 → forecast() → plot()，三步就完成一次預測。最後兩行是拿前 60 期建好的模型，套用到整份資料。",
"tidy": {
"code": "WWWusage |>\n  forecast() |>\n  plot()\nfit <- ets(y = window(x = WWWusage, end = 60))\nfc <- forecast(object = WWWusage, model = fit)",
"named": true
}
},
{
"k": "plot.forecast",
"f": "plot、autoplot",
"lv": 1,
"zh": "把預測畫出來",
"what": "畫出歷史資料、預測線，還有深淺兩層的預測區間。預設淺的是 95%，深的是 80%。",
"see": "同一個預測結果，用 plot() 和 autoplot() 各畫一次，看你喜歡哪一種風格。",
"tidy": {
"code": "library(ggplot2)\n\nwine.fit <- hw(y = wineind, h = 48)\nplot(x = wine.fit)\nautoplot(object = wine.fit)\n\nfit <- tslm(wineind ~ fourier(x = wineind, K = 4))\nfcast <- forecast(object = fit,\n                  newdata = data.frame(\n                    fourier(x = wineind, K = 4, h = 20)))\nautoplot(object = fcast)\nfcast <- splinef(y = airmiles, h = 5)\nplot(x = fcast)\nautoplot(object = fcast)",
"named": true
}
},
{
"k": "accuracy.forecast",
"f": "accuracy",
"lv": 1,
"zh": "預測準不準",
"what": "算出 RMSE、MAE、MAPE 等誤差指標。數字越小，預測離實際值越近。",
"see": "accuracy(fit1) 是看模型對舊資料貼得多近；後面再給第 201 到 300 期的實際值，才是真正在考「沒看過的資料」。兩種結果要分開看。",
"tidy": {
"code": "fit1 <- rwf(y = EuStockMarkets[1:200, 1], h = 100)\nfit2 <- meanf(y = EuStockMarkets[1:200, 1], h = 100)\naccuracy(object = fit1)\naccuracy(object = fit2)\naccuracy(object = fit1, EuStockMarkets[201:300, 1])\naccuracy(object = fit2, EuStockMarkets[201:300, 1])\nplot(x = fit1)\nlines(x = EuStockMarkets[1:300, 1])",
"named": true
}
},
{
"k": "ma",
"f": "ma",
"lv": 1,
"zh": "移動平均",
"what": "把前後幾期平均起來，抹平上上下下的波動，露出長期的走勢。",
"see": "order = 12 是一次平均 12 個月，剛好把一年的季節起伏抹掉。改成 3 再執行一次，紅線會變得比較抖。",
"tidy": {
"code": "plot(x = wineind)\nsm <- ma(x = wineind, order = 12)\nlines(x = sm, col = \"red\")",
"named": true
}
},
{
"k": "subset.ts",
"f": "subset",
"lv": 1,
"zh": "從序列裡挑出一部分",
"what": "挑出某個月、某一季，或某一段位置的資料。",
"see": "month = \"November\" 只留每年的 11 月；quarter = 3 只留第三季；start = 49 從第 49 筆開始。",
"tidy": {
"code": "plot(x = subset(x = gas, month = \"November\"))\nsubset(x = woolyrnq, quarter = 3)\nsubset(x = USAccDeaths, start = 49)",
"named": true
}
},
{
"k": "monthdays",
"f": "monthdays",
"lv": 1,
"zh": "每個月有幾天",
"what": "回傳每個月（或每季）的天數。月份長短不同會讓總數忽高忽低，除以天數比較公平。",
"see": "上下兩張圖對照：上面是原始的死亡人數，下面是除以當月天數調整過的。",
"tidy": {
"code": "par(mfrow = c(2, 1))\nplot(x = ldeaths,\n     xlab = \"Year\",\n     ylab = \"Deaths\",\n     main = \"Monthly deaths from lung disease (UK)\")\nldeaths.adj <- ldeaths / monthdays(ldeaths) * 365.25 / 12\nplot(\n  x = ldeaths.adj,\n  xlab = \"Year\",\n  ylab = \"Deaths\",\n  main = \"Adjusted monthly deaths from lung disease (UK)\")",
"named": true
}
},
{
"k": "bizdays",
"f": "bizdays",
"lv": 1,
"zh": "每個月有幾個交易日",
"what": "和 monthdays() 類似，但算的是金融市場的交易日，會扣掉週末和假日。",
"see": "FinCenter 指定市場，範例用紐約。資料本身是亂數，重點只在看天數。",
"tidy": {
"code": "x <- ts(data = rnorm(n = 30),\n        start = c(2013, 2),\n        frequency = 12)\nbizdays(x = x, FinCenter = \"New York\")",
"named": true
}
},
{
"k": "easter",
"f": "easter",
"lv": 1,
"zh": "復活節落在哪個月",
"what": "復活節有時在 3 月、有時在 4 月。這個函式標出它落在哪一期，讓模型知道那個月有節日。",
"see": "看輸出的 0 和 1；出現小數，表示假期跨了兩個月。",
"tidy": {
"code": "easter(x = wineind, easter.mon = TRUE)",
"named": true
}
},
{
"k": "is.constant",
"f": "is.constant",
"lv": 1,
"zh": "數值是不是都一樣",
"what": "檢查一串數字是不是從頭到尾都沒變。沒有變化的序列，很多方法都不能用。",
"see": "原作者沒有附範例，下面是編者寫的示範。",
"demo": "is.constant(c(5, 5, 5))\nis.constant(c(5, 6, 5))"
},
{
"k": "is.forecast",
"f": "is.forecast",
"lv": 1,
"zh": "這是不是預測結果",
"what": "檢查一個物件是不是 forecast() 做出來的預測結果，回答 TRUE 或 FALSE。",
"see": "原作者沒有附範例，下面是編者寫的示範。",
"demo": "fc <- naive(gold)\nis.forecast(fc)\nis.forecast(gold)"
},
{
"k": "is.ets",
"f": "is.ets、is.Arima 等",
"lv": 1,
"zh": "這是哪一種模型",
"what": "一組小函式，檢查一個模型是不是某一種類型，例如 is.ets()、is.Arima()。",
"see": "原作者沒有附範例，下面是編者寫的示範。",
"demo": "fit <- ets(USAccDeaths)\nis.ets(fit)\nis.Arima(fit)"
},
{
"k": "ses",
"f": "ses、holt、hw",
"lv": 2,
"zh": "指數平滑三兄弟",
"what": "越近的資料給越重的權數。ses() 適合沒有趨勢也沒有季節的資料；holt() 加上趨勢；hw() 再加上季節。",
"see": "airmiles 有趨勢沒有季節，所以用 holt()；USAccDeaths 有季節，所以用 hw()。看圖形怎麼對應到方法。",
"tidy": {
"code": "fcast <- holt(y = airmiles)\nplot(x = fcast)\ndeaths.fcast <- hw(y = USAccDeaths, h = 48)\nplot(x = deaths.fcast)",
"named": true
}
},
{
"k": "forecast.HoltWinters",
"f": "forecast（HoltWinters）",
"lv": 2,
"zh": "接手 R 內建的 HoltWinters()",
"what": "R 內建的 HoltWinters() 只負責建模型，用 forecast() 接手，就能得到預測值和預測區間。",
"see": "gamma = FALSE 表示不要季節項。",
"tidy": {
"code": "fit <- HoltWinters(x = WWWusage, gamma = FALSE)\nplot(x = forecast(object = fit))",
"named": true
}
},
{
"k": "ets",
"f": "ets",
"lv": 2,
"zh": "自動挑選指數平滑模型",
"what": "ETS 是誤差（Error）、趨勢（Trend）、季節（Seasonal）的縮寫。ets() 會試過各種組合，用資訊準則幫你挑一個。",
"see": "兩行就完成。想看它挑了哪一種，再多打一行 fit。",
"tidy": {
"code": "fit <- ets(y = USAccDeaths)\nplot(x = forecast(object = fit))",
"named": true
}
},
{
"k": "forecast.ets",
"f": "forecast（ets）",
"lv": 2,
"zh": "用 ETS 模型預測",
"what": "把 ets() 建好的模型往未來推，得到預測值和預測區間。",
"see": "h = 48 是往後預測 48 個月，也就是四年。",
"tidy": {
"code": "fit <- ets(y = USAccDeaths)\nplot(x = forecast(object = fit, h = 48))",
"named": true
}
},
{
"k": "plot.ets",
"f": "plot（ets）",
"lv": 2,
"zh": "拆開看 ETS 的零件",
"what": "畫出 ETS 模型的水準、斜率和季節成分，看模型把資料拆成了什麼。",
"see": "先看一格一個成分，再看 plot.type = \"single\" 把它們疊在同一張。",
"tidy": {
"code": "fit <- ets(y = USAccDeaths)\nplot(x = fit)\nplot(x = fit, plot.type = \"single\", ylab = \"\", col = 1:3)\n\nlibrary(ggplot2)\nautoplot(object = fit)",
"named": true
}
},
{
"k": "autoplot.seas",
"f": "autoplot（分解結果）",
"lv": 2,
"zh": "把分解結果畫出來",
"what": "時間序列可以拆成趨勢、季節和剩下的部分。這一頁教你把拆好的結果用 ggplot2 畫出來。",
"see": "decompose() 和 stl() 是 R 內建的兩種拆法，比較兩張圖的季節成分。",
"tidy": {
"code": "library(ggplot2)\nco2 |>\n  decompose() |>\n  autoplot()\nnottem |>\n  stl(s.window = \"periodic\") |>\n  autoplot()\n## Not run:\nlibrary(seasonal)\nseas(USAccDeaths) |>\n  autoplot()\n## End(Not run)",
"named": false,
"why": "原文範例比對時沒有跑完，所以只重新排版，不補參數名稱。"
}
},
{
"k": "seasonal",
"f": "seasonal、trendcycle、remainder",
"lv": 2,
"zh": "從分解結果取出一塊",
"what": "分解之後，用這三個函式分別拿出季節、趨勢循環、剩餘三個部分，方便自己再加工。",
"see": "先把紅色的趨勢線疊在原始資料上，再把四條序列排成四格一起看。",
"tidy": {
"code": "plot(x = USAccDeaths)\nfit <- stl(x = USAccDeaths, s.window = \"periodic\")\nlines(x = trendcycle(fit), col = \"red\")\n\nlibrary(ggplot2)\nautoplot(object = cbind(Data = USAccDeaths,\n                        Seasonal = seasonal(fit),\n                        Trend = trendcycle(fit),\n                        Remainder = remainder(fit)),\n         facets = TRUE) +\nlabs(x = \"Year\", y = \"\")",
"named": true
}
},
{
"k": "seasadj",
"f": "seasadj",
"lv": 2,
"zh": "季節調整",
"what": "把季節起伏拿掉，留下「扣掉季節之後」的序列。新聞說的「經季節調整」就是這個意思。",
"see": "藍線就是拿掉季節之後的旅客人數，比較容易看出真正的成長。",
"tidy": {
"code": "plot(x = AirPassengers)\nlines(\n  x = seasadj(object = decompose(x = AirPassengers,\n                                 type = \"multiplicative\")),\n  col = 4)",
"named": true
}
},
{
"k": "sindexf",
"f": "sindexf",
"lv": 2,
"zh": "預測未來的季節起伏",
"what": "從分解結果推出未來幾期的季節值，可以加回到已經去掉季節的預測上。",
"see": "一步一步看：先去季節、預測、再把 seasf 加回去。平均、下限、上限都要加。",
"tidy": {
"code": "uk.stl <- stl(x = UKDriverDeaths, s.window = \"periodic\")\nuk.sa <- seasadj(object = uk.stl)\nuk.fcast <- holt(y = uk.sa, h = 36)\nseasf <- sindexf(object = uk.stl, h = 36)\nuk.fcast$mean <- uk.fcast$mean + seasf\nuk.fcast$lower <- uk.fcast$lower + cbind(seasf, seasf)\nuk.fcast$upper <- uk.fcast$upper + cbind(seasf, seasf)\nuk.fcast$x <- UKDriverDeaths\nplot(x = uk.fcast,\n     main = \"Forecasts from Holt's method with seasonal adjustment\")",
"named": true
}
},
{
"k": "forecast.stl",
"f": "stlf",
"lv": 2,
"zh": "先去季節再預測，一行完成",
"what": "先用 STL 拆掉季節，預測剩下的部分，再把季節加回去。stlf() 一行就做完整套。",
"see": "最後一行的 stlf() 最簡短；前面是把同一套流程拆開的寫法。lambda = 0 是先取對數。",
"tidy": {
"code": "tsmod <- stlm(y = USAccDeaths, modelfunction = ar)\nplot(x = forecast(object = tsmod, h = 36))\n\ndecomp <- stl(x = USAccDeaths, s.window = \"periodic\")\nplot(x = forecast(object = decomp))\nplot(x = stlf(y = AirPassengers, lambda = 0))",
"named": true
}
},
{
"k": "stlm",
"f": "stlm",
"lv": 2,
"zh": "先去季節，再套你指定的模型",
"what": "和 stlf() 同一個想法，但只做到「建好模型」，而且可以自己指定去季節之後要用哪一種模型。",
"see": "modelfunction = ar 就是指定用自迴歸模型。",
"tidy": {
"code": "tsmod <- stlm(y = USAccDeaths, modelfunction = ar)\nforecast(object = tsmod, h = 36) |>\n  autoplot()\n\ndecomp <- stl(x = USAccDeaths, s.window = \"periodic\")\nforecast(object = decomp) |>\n  autoplot()",
"named": true
}
},
{
"k": "BoxCox",
"f": "BoxCox、InvBoxCox",
"lv": 2,
"zh": "Box-Cox 轉換",
"what": "波動隨著數值變大而變大時，先轉換一下，讓波動變得比較平均。InvBoxCox() 再轉回來。",
"see": "看 lambda 怎麼一路傳給 forecast()，這樣畫出來的預測會自動轉回原來的單位。",
"tidy": {
"code": "lambda <- BoxCox.lambda(lynx)\nlynx.fit <- ar(BoxCox(lynx, lambda))\nplot(forecast(lynx.fit, h = 20, lambda = lambda))",
"named": false,
"why": "原文範例比對時沒有跑完，所以只重新排版，不補參數名稱。"
}
},
{
"k": "BoxCox.lambda",
"f": "BoxCox.lambda",
"lv": 2,
"zh": "自動找轉換的強度",
"what": "lambda 決定轉換的強度：1 等於幾乎沒變，0 等於取對數。這個函式幫你從資料裡挑一個。",
"see": "先單獨執行第一行，再打 lambda 看看挑到的數字。",
"tidy": {
"code": "lambda <- BoxCox.lambda(x = AirPassengers, lower = 0)\nair.fit <- Arima(y = AirPassengers,\n                 order = c(0, 1, 1),\n                 seasonal = list(order = c(0, 1, 1),\n                                 period = 12),\n                 lambda = lambda)\nplot(x = forecast(object = air.fit))",
"named": true
}
},
{
"k": "tslm",
"f": "tslm",
"lv": 2,
"zh": "時間序列的線性迴歸",
"what": "和 lm() 一樣做迴歸，但公式裡可以直接寫 trend 和 season，不用自己造變數。",
"see": "第一行是自己造一份有趨勢又有季節的資料；重點在公式 y ~ trend + season。",
"tidy": {
"code": "y <- ts(data = rnorm(n = 120, mean = 0, sd = 3) + 1:120 +\n               20 * sin(2 * pi * (1:120) / 12),\n        frequency = 12)\nfit <- tslm(y ~ trend + season)\nplot(x = forecast(object = fit, h = 20))",
"named": true
}
},
{
"k": "forecast.lm",
"f": "forecast（tslm、lm）",
"lv": 2,
"zh": "用迴歸模型預測",
"what": "把 tslm() 或 lm() 的迴歸模型往未來推。只有 trend 和 season 時，告訴它幾期就好。",
"see": "h = 20 就夠了。模型裡如果有別的變數，還要用 newdata 給未來的值。",
"tidy": {
"code": "y <- ts(data = rnorm(n = 120, mean = 0, sd = 3) + 1:120 +\n               20 * sin(2 * pi * (1:120) / 12),\n        frequency = 12)\nfit <- tslm(y ~ trend + season)\nplot(x = forecast(object = fit, h = 20))",
"named": true
}
},
{
"k": "seasonaldummy",
"f": "seasonaldummy",
"lv": 2,
"zh": "季節虛擬變數",
"what": "用 0 和 1 標出現在是哪一個月，讓迴歸模型認得季節。最後一季會省略，當作比較的基準。",
"see": "前半段是自己造變數的完整做法，後半段用 tslm() 的 season 一個字就完成。兩段比一比。",
"tidy": {
"code": "plot(x = ldeaths)\n\n# Using seasonal dummy variables\nmonth <- seasonaldummy(x = ldeaths)\ndeaths.lm <- tslm(ldeaths ~ month)\ntsdisplay(x = residuals(object = deaths.lm))\nldeaths.fcast <- forecast(\n  object = deaths.lm,\n  data.frame(month = I(seasonaldummy(x = ldeaths, h = 36))))\nplot(x = ldeaths.fcast)\n\n# A simpler approach to seasonal dummy variables\ndeaths.lm <- tslm(ldeaths ~ season)\nldeaths.fcast <- forecast(object = deaths.lm, h = 36)\nplot(x = ldeaths.fcast)",
"named": true
}
},
{
"k": "CV",
"f": "CV",
"lv": 2,
"zh": "比較迴歸模型的成績單",
"what": "一次給出交叉驗證值、AIC、AICc、BIC 和調整後 R 平方，用來比較幾個迴歸模型。",
"see": "fit1 有趨勢、fit2 沒有。前四個數字越小越好，AdjR2 越大越好。資料是亂數，每次結果會有些不同。",
"tidy": {
"code": "y <- ts(data = rnorm(n = 120, mean = 0, sd = 3) +\n               20 * sin(2 * pi * (1:120) / 12),\n        frequency = 12)\nfit1 <- tslm(y ~ trend + season)\nfit2 <- tslm(y ~ season)\nCV(fit1)\nCV(fit2)",
"named": true
}
},
{
"k": "ndiffs",
"f": "ndiffs",
"lv": 2,
"zh": "要差分幾次才平穩",
"what": "用單根檢定估計序列要做幾次差分，才會變成平穩的序列。",
"see": "第二行先取對數、再做季節差分，然後才問「還要再差分幾次」。",
"tidy": {
"code": "ndiffs(x = WWWusage)\nndiffs(x = diff(x = log(x = AirPassengers), 12))",
"named": true
}
},
{
"k": "nsdiffs",
"f": "nsdiffs",
"lv": 2,
"zh": "要做幾次季節差分",
"what": "和 ndiffs() 同一個問題，但問的是季節差分，例如今年 1 月減去年 1 月。",
"see": "一行一個數字。拿這個答案去對照 auto.arima() 挑到的模型。",
"tidy": {
"code": "nsdiffs(x = AirPassengers)",
"named": true
}
},
{
"k": "auto.arima",
"f": "auto.arima",
"lv": 2,
"zh": "自動挑選 ARIMA 模型",
"what": "在各種 ARIMA 模型裡搜尋，用 AICc、AIC 或 BIC 挑一個最好的。這是 forecast 套件最有名的函式。",
"see": "兩行就完成一次 ARIMA 預測。想看它挑了什麼，再多打一行 fit。",
"tidy": {
"code": "fit <- auto.arima(y = WWWusage)\nplot(x = forecast(object = fit, h = 20))",
"named": true
}
},
{
"k": "Arima",
"f": "Arima",
"lv": 2,
"zh": "自己指定 ARIMA 模型",
"what": "你決定階數，它負責估計。比 R 內建的 arima() 多了漂移項，也能把建好的模型套到新資料上。",
"see": "order = c(3, 1, 0) 依序是自迴歸、差分、移動平均的階數。後半段示範把舊模型套到 1957 年以後的資料，看預測準不準。",
"tidy": {
"code": "library(ggplot2)\nWWWusage |>\n  Arima(order = c(3, 1, 0)) |>\n  forecast(h = 20) |>\n  autoplot()\n\n# Fit model to first few years of AirPassengers data\nair.model <- Arima(\n  y = window(x = AirPassengers, end = 1956 + 11 / 12),\n  order = c(0, 1, 1),\n  seasonal = list(order = c(0, 1, 1), period = 12),\n  lambda = 0)\nplot(x = forecast(object = air.model, h = 48))\nlines(x = AirPassengers)\n\n# Apply fitted model to later data\nair.model2 <- Arima(y = window(x = AirPassengers,\n                               start = 1957),\n                    model = air.model)\n\n# Forecast accuracy measures on the log scale.\n# in-sample one-step forecasts.\naccuracy(object = air.model)\n# out-of-sample one-step forecasts.\naccuracy(object = air.model2)\n# out-of-sample multi-step forecasts\naccuracy(object = forecast(object = air.model,\n                           h = 48,\n                           lambda = NULL),\n         log(x = window(x = AirPassengers, start = 1957)))",
"named": true
}
},
{
"k": "forecast.Arima",
"f": "forecast（Arima）",
"lv": 2,
"zh": "用 ARIMA 模型預測",
"what": "把建好的 ARIMA 或 ARFIMA 模型往未來推，得到預測值和預測區間。",
"see": "前兩行是 ARIMA；後半段的 ARFIMA 屬於第三章，可以先跳過。",
"tidy": {
"code": "fit <- Arima(y = WWWusage, order = c(3, 1, 0))\nplot(x = forecast(object = fit))\n\nlibrary(fracdiff)\nx <- fracdiff.sim(n = 100, ma = -0.4, d = 0.3)$series\nfit <- arfima(y = x)\nplot(x = forecast(object = fit, h = 30))",
"named": true
}
},
{
"k": "arimaorder",
"f": "arimaorder",
"lv": 2,
"zh": "讀出 ARIMA 的階數",
"what": "從建好的模型裡讀出 p、d、q 等階數，寫程式時很方便。",
"see": "資料 → 自動挑模型 → 讀出階數，一行三步。",
"tidy": {
"code": "WWWusage |>\n  auto.arima() |>\n  arimaorder()",
"named": false
}
},
{
"k": "checkresiduals",
"f": "checkresiduals",
"lv": 2,
"zh": "檢查模型的剩餘誤差",
"what": "好的模型，剩下的誤差應該像雜訊、看不出規律。它一次畫三張圖，再做一個檢定。",
"see": "p 值太小（例如小於 0.05），表示誤差裡還有規律，模型可以再改進。",
"tidy": {
"code": "fit <- ets(y = WWWusage)\ncheckresiduals(object = fit)",
"named": true
}
},
{
"k": "residuals.forecast",
"f": "residuals",
"lv": 2,
"zh": "取出殘差",
"what": "殘差＝實際值減去模型的配適值。做過轉換的模型，可以選要看哪一種尺度的殘差。",
"see": "比較兩張圖的縱軸：type = \"response\" 是原來的單位。",
"tidy": {
"code": "fit <- Arima(y = lynx, order = c(4, 0, 0), lambda = 0.5)\n\nplot(x = residuals(object = fit))\nplot(x = residuals(object = fit, type = \"response\"))",
"named": true
}
},
{
"k": "fitted.Arima",
"f": "fitted",
"lv": 2,
"zh": "取出配適值",
"what": "模型對「已經發生過的每一期」的預測。預設是往前一期，也可以看往前兩期、三期。",
"see": "紅、綠、藍三條線是往前 1、2、3 期的配適值，看得越遠、離黑線通常越遠。",
"tidy": {
"code": "fit <- ets(y = WWWusage)\nplot(x = WWWusage)\nlines(x = fitted(object = fit), col = \"red\")\nlines(x = fitted(object = fit, h = 2), col = \"green\")\nlines(x = fitted(object = fit, h = 3), col = \"blue\")\nlegend(x = \"topleft\",\n       legend = paste(\"h =\", 1:3),\n       col = 2:4,\n       lty = 1)",
"named": true
}
},
{
"k": "getResponse",
"f": "getResponse",
"lv": 2,
"zh": "從模型裡拿回原始資料",
"what": "模型建好之後，手邊只有模型，用它可以拿回當初建模型用的資料。",
"see": "原作者沒有附範例，下面是編者寫的示範。",
"demo": "fit <- ets(WWWusage)\nhead(getResponse(fit))\nhead(WWWusage)"
},
{
"k": "findfrequency",
"f": "findfrequency",
"lv": 2,
"zh": "找出主要的週期",
"what": "不知道資料多久循環一次時，請它幫忙估計。",
"see": "三份資料依序是月資料、半小時資料、年資料，看它各猜出多少。",
"tidy": {
"code": "# Monthly data\nfindfrequency(USAccDeaths)\n# Half-hourly data\nfindfrequency(taylor)\n# Annual data\nfindfrequency(lynx)",
"named": false
}
},
{
"k": "na.interp",
"f": "na.interp",
"lv": 2,
"zh": "補上缺漏的值",
"what": "沒有季節的資料用直線補；有季節的資料，先去掉季節再補，最後加回來。",
"see": "gold 這份金價資料本來就有缺值，圖上看到的是補好之後的樣子。",
"tidy": {
"code": "data(gold)\nplot(x = na.interp(x = gold))",
"named": true
}
},
{
"k": "tsoutliers",
"f": "tsoutliers",
"lv": 2,
"zh": "找出離群值",
"what": "指出哪幾個位置的值很可疑，並建議換成多少。它只給建議，不會改你的資料。",
"see": "index 是位置，replacements 是建議的新值。",
"tidy": {
"code": "data(gold)\ntsoutliers(x = gold)",
"named": true
}
},
{
"k": "tsclean",
"f": "tsclean",
"lv": 2,
"zh": "一次清好缺值和離群值",
"what": "找出離群值、補上缺值，直接回傳清理過的序列。用之前先想清楚：離群值有時才是重點。",
"see": "這一行不會印出東西。多打一行 plot(cleangold)，看看清理後的樣子。",
"tidy": {
"code": "cleangold <- tsclean(x = gold)",
"named": true
}
},
{
"k": "theta_model",
"f": "theta_model",
"lv": 2,
"zh": "Theta 模型",
"what": "一種簡單但在預測競賽裡表現很好的方法，相當於「簡單指數平滑加上漂移」。這裡只做到建模型。",
"see": "先建模型，再預測、再畫圖。",
"tidy": {
"code": "nile_fit <- theta_model(y = Nile)\nforecast(object = nile_fit) |>\n  autoplot()",
"named": true
}
},
{
"k": "forecast.theta_model",
"f": "thetaf",
"lv": 2,
"zh": "用 Theta 方法預測",
"what": "thetaf() 把建模型和預測合成一步；有季節的資料會先去季節，預測完再加回來。",
"see": "範例是兩步的寫法；改成 thetaf(Nile) |> autoplot() 結果相同。",
"tidy": {
"code": "nile_fit <- theta_model(y = Nile)\nforecast(object = nile_fit) |>\n  autoplot()",
"named": true
}
},
{
"k": "croston_model",
"f": "croston_model",
"lv": 2,
"zh": "斷斷續續的需求",
"what": "有些商品好幾天賣不出一個，資料裡很多 0。Croston 方法把「多久賣一次」和「一次賣多少」分開估計。",
"see": "資料是用 rpois() 造的亂數，每次執行都不同，也有可能剛好出現太少非 0 的值。",
"tidy": {
"code": "y <- rpois(n = 20, lambda = 0.3)\nfit <- croston_model(y = y)\nforecast(object = fit) |>\n  autoplot()",
"named": true
}
},
{
"k": "forecast.croston_model",
"f": "croston",
"lv": 2,
"zh": "用 Croston 方法預測",
"what": "croston() 把建模型和預測合成一步，得到平均每期的需求量。",
"see": "預測是一條水平線，意思是「平均每期賣多少」，不是說每天都剛好賣這麼多。",
"tidy": {
"code": "y <- rpois(n = 20, lambda = 0.3)\nfcast <- croston(y = y)\nautoplot(object = fcast)",
"named": true
}
},
{
"k": "geom_forecast",
"f": "geom_forecast",
"lv": 2,
"zh": "在 ggplot 圖上加一層預測",
"what": "已經用 ggplot2 畫好圖了，加上這一層，預測就直接接在後面。",
"see": "從 autoplot(USAccDeaths) + geom_forecast() 這一行開始看就好，後面是比較進階的畫法。原作者把整段標成不自動執行。",
"tidy": {
"code": "## Not run:\nlibrary(ggplot2)\nautoplot(USAccDeaths) + geom_forecast()\n\nlungDeaths <- cbind(mdeaths, fdeaths)\nautoplot(lungDeaths) + geom_forecast()\n\n# Using fortify.ts\np <- ggplot(aes(x = x, y = y), data = USAccDeaths)\np <- p + geom_line()\np + geom_forecast()\n\n# Without fortify.ts\ndata <- data.frame(USAccDeaths = as.numeric(USAccDeaths),\n                   time = as.numeric(time(USAccDeaths)))\np <- ggplot(aes(x = time, y = USAccDeaths), data = data)\np <- p + geom_line()\np + geom_forecast()\n\np + geom_forecast(h = 60)\np <- ggplot(aes(x = time, y = USAccDeaths), data = data)\np + geom_forecast(level = c(70, 98))\np + geom_forecast(level = c(70, 98), colour = \"lightblue\")\n\n#Add forecasts to multivariate series with colour groups\nlungDeaths <- cbind(mdeaths, fdeaths)\nautoplot(lungDeaths) +\ngeom_forecast(forecast(mdeaths), series = \"mdeaths\")\n## End(Not run)",
"named": false,
"why": "原文範例比對時沒有跑完，所以只重新排版，不補參數名稱。"
}
},
{
"k": "fourier",
"f": "fourier",
"lv": 3,
"zh": "用正弦、餘弦描述季節",
"what": "季節很長（例如每天的資料，一年 365 期）時，用幾組正弦和餘弦曲線來描述季節，比用很多虛擬變數省。",
"see": "K 是用幾組曲線，越大彎得越細。注意預測時 fourier() 要再給 h，產生未來的值。",
"tidy": {
"code": "library(ggplot2)\n\n# Using Fourier series for a \"ts\" object\n# In practice, K should be chosen to minimize the AICc\ndeaths.model <- auto.arima(y = USAccDeaths,\n                           xreg = fourier(x = USAccDeaths,\n                                          K = 5),\n                           seasonal = FALSE)\ndeaths.fcast <- forecast(\n  object = deaths.model,\n  xreg = fourier(x = USAccDeaths, K = 5, h = 36))\nautoplot(object = deaths.fcast) + xlab(\"Year\")\n\n# Using Fourier series for a \"msts\" object\ntaylor.lm <- tslm(taylor ~ fourier(x = taylor, K = c(3, 3)))\ntaylor.fcast <- forecast(\n  object = taylor.lm,\n  data.frame(fourier(x = taylor, K = c(3, 3), h = 270)))\nautoplot(object = taylor.fcast)",
"named": true
}
},
{
"k": "msts",
"f": "msts",
"lv": 3,
"zh": "有好幾種季節的序列",
"what": "半小時一筆的用電量，同時有「一天」和「一週」兩種循環。msts() 讓一條序列記得不只一種週期。",
"see": "seasonal.periods 的三個數字，是一天、一週、一年各有幾個半小時。",
"tidy": {
"code": "x <- msts(\n  data = taylor,\n  seasonal.periods = c(2 * 24, 2 * 24 * 7, 2 * 24 * 365),\n  start = 2000 + 22 / 52)\ny <- msts(data = USAccDeaths,\n          seasonal.periods = 12,\n          start = 1949)",
"named": true
}
},
{
"k": "mstl",
"f": "mstl",
"lv": 3,
"zh": "拆出好幾種季節",
"what": "STL 的加強版，可以把多種季節一層一層拆開。",
"see": "看 taylor 用電量被拆出「一天」和「一週」兩層季節。",
"tidy": {
"code": "library(ggplot2)\nmstl(x = taylor) |>\n  autoplot()\nmstl(x = AirPassengers, lambda = \"auto\") |>\n  autoplot()",
"named": true
}
},
{
"k": "dshw",
"f": "dshw",
"lv": 3,
"zh": "兩種季節的 Holt-Winters",
"what": "把 Holt-Winters 擴充成同時處理兩種季節，例如一天和一週。",
"see": "20 和 5 是兩個季節的長度，長的要是短的整數倍。原作者標了不自動執行，因為比較花時間。",
"tidy": {
"code": "## Not run:\nfcast <- dshw(y = taylor)\nplot(x = fcast)\n\nt <- seq(0, 5, by = 1 / 20)\nx <- exp(sin(2 * pi * t) + cos(2 * pi * t * 4) +\n         rnorm(n = length(t), mean = 0, sd = 0.1))\nfit <- dshw(y = x, period1 = 20, period2 = 5)\nplot(x = fit)\n## End(Not run)",
"named": true
}
},
{
"k": "bats",
"f": "bats",
"lv": 3,
"zh": "BATS 模型",
"what": "指數平滑加上四樣東西：Box-Cox 轉換、ARMA 誤差、趨勢、季節。適合複雜的季節。",
"see": "程式很短，但計算很重，所以原作者標了不自動執行。",
"tidy": {
"code": "## Not run:\nfit <- bats(USAccDeaths)\nplot(forecast(fit))\n\ntaylor.fit <- bats(taylor)\nplot(forecast(taylor.fit))\n## End(Not run)",
"named": false,
"why": "這個範例跑太久，沒有比對輸出，所以只重新排版，不補參數名稱。"
}
},
{
"k": "tbats",
"f": "tbats",
"lv": 3,
"zh": "TBATS 模型",
"what": "BATS 再加上三角函數（T）來描述季節，連「一年 365.25 天」這種不是整數的週期都能處理。",
"see": "和 bats() 的範例幾乎一樣，可以對照著看。",
"tidy": {
"code": "## Not run:\nfit <- tbats(USAccDeaths)\nplot(forecast(fit))\n\ntaylor.fit <- tbats(taylor)\nplot(forecast(taylor.fit))\n## End(Not run)",
"named": false,
"why": "這個範例跑太久，沒有比對輸出，所以只重新排版，不補參數名稱。"
}
},
{
"k": "forecast.bats",
"f": "forecast（bats、tbats）",
"lv": 3,
"zh": "用 BATS、TBATS 預測",
"what": "把這兩種模型往未來推，得到預測值和預測區間。",
"see": "寫法和其他模型完全相同：先建模型，再 forecast()，再畫圖。",
"tidy": {
"code": "## Not run:\nfit <- bats(USAccDeaths)\nplot(forecast(fit))\n\ntaylor.fit <- bats(taylor)\nplot(forecast(taylor.fit))\n## End(Not run)",
"named": false,
"why": "這個範例跑太久，沒有比對輸出，所以只重新排版，不補參數名稱。"
}
},
{
"k": "plot.bats",
"f": "plot（bats、tbats）",
"lv": 3,
"zh": "拆開看 BATS 的零件",
"what": "畫出模型裡的水準、斜率和各個季節成分。",
"see": "range.bars = TRUE 會在旁邊加上長條，讓你比較各成分的大小。",
"tidy": {
"code": "## Not run:\nfit <- tbats(y = USAccDeaths)\nplot(x = fit)\nautoplot(object = fit, range.bars = TRUE)\n## End(Not run)",
"named": true
}
},
{
"k": "tbats.components",
"f": "tbats.components",
"lv": 3,
"zh": "取出 TBATS 的成分",
"what": "把水準、斜率、季節成分拿出來變成序列，方便自己再分析。",
"see": "use.parallel = FALSE 是不要用多核心計算。",
"tidy": {
"code": "## Not run:\nfit <- tbats(y = USAccDeaths, use.parallel = FALSE)\ncomponents <- tbats.components(fit)\nplot(x = components)\n## End(Not run)",
"named": true
}
},
{
"k": "spline_model",
"f": "spline_model",
"lv": 3,
"zh": "三次平滑樣條模型",
"what": "用平滑的曲線描述歷史走勢，未來則沿著直線延伸。它等於一種有限制的 ARIMA(0,2,2)。",
"see": "先直接印出 fit，再看圖。",
"tidy": {
"code": "fit <- spline_model(y = uspop)\nfit\nfit |>\n  forecast() |>\n  autoplot()",
"named": true
}
},
{
"k": "forecast.spline_model",
"f": "splinef",
"lv": 3,
"zh": "用平滑樣條預測",
"what": "從平滑樣條的尾端沿直線往未來延伸，適合年資料這種短而平滑的序列。",
"see": "uspop 是美國每十年的人口。summary() 會列出模型與誤差的細節。",
"tidy": {
"code": "fit <- spline_model(y = uspop)\nfcast <- forecast(object = fit)\nautoplot(object = fcast)\nsummary(object = fcast)",
"named": true
}
},
{
"k": "forecast.StructTS",
"f": "forecast（StructTS）",
"lv": 3,
"zh": "接手結構時間序列模型",
"what": "R 內建的 StructTS() 建立結構時間序列模型，用 forecast() 接手預測。",
"see": "\"level\" 是最簡單的一種，只有會慢慢移動的水準。",
"tidy": {
"code": "fit <- StructTS(x = WWWusage, type = \"level\")\nplot(x = forecast(object = fit))",
"named": true
}
},
{
"k": "arfima",
"f": "arfima",
"lv": 3,
"zh": "長記憶模型 ARFIMA",
"what": "差分的次數可以是小數，用來描述「很久以前的影響還慢慢留著」的序列。",
"see": "fracdiff.sim() 先造一條 d = 0.3 的資料，再看 arfima() 能不能估回來。",
"tidy": {
"code": "library(fracdiff)\nx <- fracdiff.sim(n = 100, ma = -0.4, d = 0.3)$series\nfit <- arfima(y = x)\ntsdisplay(x = residuals(object = fit))",
"named": true
}
},
{
"k": "arima.errors",
"f": "arima.errors",
"lv": 3,
"zh": "迴歸加 ARIMA 的誤差",
"what": "迴歸模型的誤差如果是 ARIMA，這個函式取出「扣掉迴歸之後」的那條序列。它和 residuals() 不一樣。",
"see": "原作者沒有附範例，下面是編者寫的示範。",
"demo": "fit <- Arima(USAccDeaths, order = c(1, 1, 0),\n             xreg = fourier(USAccDeaths, K = 2))\nplot(arima.errors(fit))"
},
{
"k": "plot.Arima",
"f": "plot（Arima）",
"lv": 3,
"zh": "畫出特徵根",
"what": "把 AR 和 MA 的反根畫在單位圓上。點都在圓內，模型才穩定；越靠近圓周越要小心。",
"see": "比較兩個模型的點落在哪裡。跑到圓外的點會標成紅色。",
"tidy": {
"code": "library(ggplot2)\n\nfit <- Arima(y = WWWusage, order = c(3, 1, 0))\nplot(x = fit)\nautoplot(object = fit)\n\nfit <- Arima(y = woolyrnq,\n             order = c(2, 0, 0),\n             seasonal = c(2, 1, 1))\nplot(x = fit)\nautoplot(object = fit)\n\nplot(x = ar.ols(x = gold[1:61]))\nautoplot(object = ar.ols(x = gold[1:61]))",
"named": true
}
},
{
"k": "ocsb.test",
"f": "ocsb.test",
"lv": 3,
"zh": "季節單根檢定",
"what": "檢定序列需不需要做季節差分，是 nsdiffs() 背後可以選用的檢定之一。",
"see": "把檢定統計量和臨界值比較，再對照 nsdiffs() 的答案。",
"tidy": {
"code": "ocsb.test(x = AirPassengers)",
"named": true
}
},
{
"k": "tsCV",
"f": "tsCV",
"lv": 3,
"zh": "時間序列交叉驗證",
"what": "一次多給模型一期資料、預測下一期，反覆做到最後，收集所有的預測誤差。比只切一次更可靠。",
"see": "先看 far2 怎麼寫：它是一個「給我資料和期數、還你預測」的函式。window = 30 是每次只用最近 30 期。",
"tidy": {
"code": "# Fit an AR(2) model to each rolling origin subset\nfar2 <- function(x,\n                 h) forecast(\n  object = Arima(y = x, order = c(2, 0, 0)),\n  h = h)\ne <- tsCV(y = lynx, forecastfunction = far2, h = 1)\n\n# Fit the same model with a rolling window of length 30\ne <- tsCV(y = lynx,\n          forecastfunction = far2,\n          h = 1,\n          window = 30)\n\n# Example with exogenous predictors\nfar2_xreg <- function(x, h, xreg, newxreg) {\n  forecast(\n    object = Arima(y = x, order = c(2, 0, 0), xreg = xreg),\n    xreg = newxreg)\n}\n\ny <- ts(data = rnorm(n = 50))\nxreg <- matrix(data = rnorm(n = 100), ncol = 2)\ne <- tsCV(y = y,\n          forecastfunction = far2_xreg,\n          h = 3,\n          xreg = xreg)",
"named": true
}
},
{
"k": "dm.test",
"f": "dm.test",
"lv": 3,
"zh": "兩種預測誰比較準",
"what": "Diebold-Mariano 檢定：兩種方法的誤差差這麼多，是真的有差，還是碰巧？",
"see": "前半段比的是舊資料，後半段用前 80 期建模、後 20 期來考，這樣才公平。",
"tidy": {
"code": "# Test on in-sample one-step forecasts\nf1 <- ets(WWWusage)\nf2 <- auto.arima(WWWusage)\naccuracy(f1)\naccuracy(f2)\ndm.test(residuals(f1),\n        residuals(f2),\n        h = 1)\n\n# Test on out-of-sample one-step forecasts\nf1 <- ets(WWWusage[1:80])\nf2 <- auto.arima(WWWusage[1:80])\nf1.out <- ets(WWWusage[81:100], model = f1)\nf2.out <- Arima(WWWusage[81:100], model = f2)\naccuracy(f1.out)\naccuracy(f2.out)\ndm.test(residuals(f1.out),\n        residuals(f2.out),\n        h = 1)",
"named": false,
"why": "補上參數名稱後輸出跟原文不同，所以只重新排版。"
}
},
{
"k": "CVar",
"f": "CVar",
"lv": 3,
"zh": "自迴歸模型的 k 折交叉驗證",
"what": "對自迴歸類的模型做 k 折交叉驗證，並檢查殘差還有沒有自相關。",
"see": "k = 5 是分成五份輪流考。最後的自相關圖用來確認這個做法適不適用。",
"tidy": {
"code": "modelcv <- CVar(y = lynx, k = 5, lambda = 0.15)\nprint(x = modelcv)\nprint(x = modelcv$fold1)\n\nlibrary(ggplot2)\nautoplot(object = lynx, series = \"Data\") +\nautolayer(object = modelcv$testfit, series = \"Fits\") +\nautolayer(object = modelcv$residuals, series = \"Residuals\")\nggAcf(x = modelcv$residuals)",
"named": true
}
},
{
"k": "simulate.ets",
"f": "simulate",
"lv": 3,
"zh": "用模型模擬未來",
"what": "照著模型的規則，產生一條「可能發生」的未來。多做幾次，就能看到不確定性有多大。",
"see": "紅線每次執行都不一樣，多按幾次執行看看。",
"tidy": {
"code": "fit <- ets(y = USAccDeaths)\nplot(x = USAccDeaths, xlim = c(1973, 1982))\nlines(x = simulate(object = fit, nsim = 36), col = \"red\")",
"named": true
}
},
{
"k": "bld.mbb.bootstrap",
"f": "bld.mbb.bootstrap",
"lv": 3,
"zh": "重抽出很多條相似的序列",
"what": "把序列轉換、拆解，打散剩餘的部分再組回去，造出很多條長得像的序列。是下一頁 bagging 的材料。",
"see": "得到的是 100 條序列的清單。加一行 plot(bootstrapped_series[[2]]) 看其中一條。",
"tidy": {
"code": "bootstrapped_series <- bld.mbb.bootstrap(x = WWWusage,\n                                         num = 100)",
"named": true
}
},
{
"k": "baggedModel",
"f": "baggedModel",
"lv": 3,
"zh": "一百個模型一起投票",
"what": "對重抽出來的每條序列各建一個模型，再把預測平均起來。通常比單一模型穩定。",
"see": "因為要建很多個模型，執行會等比較久。",
"tidy": {
"code": "fit <- baggedModel(y = WWWusage)\nfcast <- forecast(object = fit)\nplot(x = fcast)",
"named": true
}
},
{
"k": "forecast.baggedModel",
"f": "forecast（baggedModel）",
"lv": 3,
"zh": "用 bagging 模型預測",
"what": "把一百個模型的預測合成一個。",
"see": "前半段每條序列都用 ets()；後半段改用 auto.arima()，會慢很多，所以原作者標了不自動執行。",
"tidy": {
"code": "fit <- baggedModel(y = WWWusage)\nfcast <- forecast(object = fit)\nplot(x = fcast)\n\n## Not run:\nfit2 <- baggedModel(y = WWWusage, fn = auto.arima)\nfcast2 <- forecast(object = fit2)\nplot(x = fcast2)\naccuracy(object = fcast2)\n## End(Not run)",
"named": true
}
},
{
"k": "nnetar",
"f": "nnetar",
"lv": 3,
"zh": "類神經網路模型",
"what": "把過去幾期當作輸入，用一層隱藏層的類神經網路來預測。能抓到彎彎曲曲的關係。",
"see": "起始值是隨機的，每次結果會有一點不同。decay 和 maxit 是傳給 nnet() 的設定。",
"tidy": {
"code": "fit <- nnetar(y = lynx)\nfcast <- forecast(object = fit)\nplot(x = fcast)\n\n## Arguments can be passed to nnet()\nfit <- nnetar(y = lynx, decay = 0.5, maxit = 150)\nplot(x = forecast(object = fit))\nlines(x = lynx)\n\n## Fit model to first 100 years of lynx data\nfit <- nnetar(y = window(x = lynx, end = 1920),\n              decay = 0.5,\n              maxit = 150)\nplot(x = forecast(object = fit, h = 14))\nlines(x = lynx)\n\n## Apply fitted model to later data, including all optional arguments\nfit2 <- nnetar(y = window(x = lynx, start = 1921),\n               model = fit)",
"named": true
}
},
{
"k": "forecast.nnetar",
"f": "forecast（nnetar）",
"lv": 3,
"zh": "用類神經網路預測",
"what": "把 nnetar() 的模型往未來推。它預設不給預測區間，要加上 PI = TRUE 用模擬算出來。",
"see": "前三行是基本用法；PI = TRUE 那一段比較花時間。",
"tidy": {
"code": "## Fit & forecast model\nfit <- nnetar(y = USAccDeaths, size = 2)\nfcast <- forecast(object = fit, h = 20)\nplot(x = fcast)\n\n## Not run:\n## Include prediction intervals in forecast\nfcast2 <- forecast(object = fit,\n                   h = 20,\n                   PI = TRUE,\n                   npaths = 100)\nplot(x = fcast2)\n\n## Set up out-of-sample innovations using cross-validation\nfit_cv <- CVar(y = USAccDeaths, size = 2)\nres_sd <- sd(x = fit_cv$residuals, na.rm = TRUE)\nmyinnovs <- rnorm(n = 20 * 100, mean = 0, sd = res_sd)\n## Forecast using new innovations\nfcast3 <- forecast(object = fit,\n                   h = 20,\n                   PI = TRUE,\n                   npaths = 100,\n                   innov = myinnovs)\nplot(x = fcast3)\n## End(Not run)",
"named": true
}
},
{
"k": "modelAR",
"f": "modelAR",
"lv": 3,
"zh": "把你自己的模型放進來",
"what": "只要你能寫出「怎麼估計」和「怎麼預測」兩個函式，它就能幫你做成自迴歸的預測。原作者註明是實驗性的功能。",
"see": "my_lm 是估計，predict.lsfit 是預測，然後一起交給 modelAR()。",
"tidy": {
"code": "## Set up functions\nmy_lm <- function(x, y) {\n  structure(.Data = lsfit(x = x, y = y), class = \"lsfit\")\n}\npredict.lsfit <- function(object, newdata = NULL) {\n  n <- length(object$qr$qt)\n  if (is.null(newdata)) {\n    z <- numeric(n)\n    z[seq_len(object$qr$rank)] <- object$qr$qt[seq_len(object$qr$rank)]\n    as.numeric(x = qr.qy(qr = object$qr, y = z))\n  } else {\n    sum(object$coefficients * c(1, newdata))\n  }\n}\n# Fit an AR(2) model\nfit <- modelAR(y = lynx,\n               p = 2,\n               FUN = my_lm,\n               predict.FUN = predict.lsfit,\n               lambda = 0.5,\n               scale.inputs = TRUE)\nforecast(object = fit, h = 20) |>\n  autoplot()",
"named": true
}
},
{
"k": "forecast.modelAR",
"f": "forecast（modelAR）",
"lv": 3,
"zh": "用自訂模型預測",
"what": "把上一頁 modelAR() 的結果往未來推。",
"see": "這一頁原作者沒有附範例，請看上一頁 modelAR 的最後一行。"
},
{
"k": "forecast.mts",
"f": "forecast（多條序列）",
"lv": 3,
"zh": "一次預測好幾條序列",
"what": "給它好幾條併在一起的序列，它會一條一條分開預測，再收在同一個結果裡。",
"see": "原作者沒有附範例，下面是編者寫的示範。",
"demo": "lungDeaths <- cbind(mdeaths, fdeaths)\nfc <- forecast(lungDeaths, h = 12)\nplot(fc)"
},
{
"k": "forecast.mlm",
"f": "forecast（多個反應變數）",
"lv": 3,
"zh": "好幾個反應變數的迴歸預測",
"what": "迴歸的左邊同時有好幾個變數時，用這個來預測。",
"see": "前半段是時間序列，用 h 給期數；後半段不是時間序列，用 newdata 給新的 x。",
"tidy": {
"code": "lungDeaths <- cbind(mdeaths, fdeaths)\nfit <- tslm(lungDeaths ~ trend + season)\nfcast <- forecast(object = fit, h = 10)\n\ncarPower <- as.matrix(x = mtcars[, c(\"qsec\", \"hp\")])\ncarmpg <- mtcars[, \"mpg\"]\nfit <- lm(carPower ~ carmpg)\nfcast <- forecast(object = fit,\n                  newdata = data.frame(carmpg = 30))",
"named": true
}
},
{
"k": "plot.mforecast",
"f": "plot、autoplot（多條序列）",
"lv": 3,
"zh": "畫出多條序列的預測",
"what": "每條序列一格，各自畫出歷史、預測和區間。",
"see": "接在上一頁 forecast.mlm 的範例後面看，同樣的資料，這裡把它畫出來。",
"tidy": {
"code": "library(ggplot2)\n\nlungDeaths <- cbind(mdeaths, fdeaths)\nfit <- tslm(lungDeaths ~ trend + season)\nfcast <- forecast(object = fit, h = 10)\nplot(x = fcast)\nautoplot(object = fcast)\n\ncarPower <- as.matrix(x = mtcars[, c(\"qsec\", \"hp\")])\ncarmpg <- mtcars[, \"mpg\"]\nfit <- lm(carPower ~ carmpg)\nfcast <- forecast(object = fit,\n                  newdata = data.frame(carmpg = 30))\nplot(x = fcast, xlab = \"Year\")\nautoplot(object = fcast, xlab = rep(x = \"Year\", times = 2))",
"named": true
}
},
{
"k": "modeldf",
"f": "modeldf",
"lv": 3,
"zh": "模型用掉幾個自由度",
"what": "算出模型用掉的自由度，checkresiduals() 做檢定時會用到。",
"see": "原作者沒有附範例，下面是編者寫的示範。",
"demo": "fit <- ets(USAccDeaths)\nmodeldf(fit)"
},
{
"k": "gas",
"f": "gas",
"lv": 0,
"zh": "澳洲每月瓦斯產量",
"what": "1956 到 1995 年的月資料，季節起伏越來越大，很適合練習 Box-Cox 轉換。",
"see": "三種圖看同一份資料。",
"tidy": {
"code": "plot(x = gas)\nseasonplot(x = gas)\ntsdisplay(x = gas)",
"named": true
}
},
{
"k": "gold",
"f": "gold",
"lv": 0,
"zh": "每日早盤金價",
"what": "1985 年 1 月 1 日到 1989 年 3 月 31 日，單位是美元。裡面有缺值和一個離群值，適合練習資料清理。",
"see": "用 tsdisplay() 一次看三張圖。",
"tidy": {
"code": "tsdisplay(x = gold)",
"named": true
}
},
{
"k": "taylor",
"f": "taylor",
"lv": 0,
"zh": "每半小時用電量",
"what": "英格蘭與威爾斯，2000 年 6 月 5 日到 8 月 27 日，單位是百萬瓦。同時有一天和一週兩種循環。",
"see": "畫出來就看得到兩種循環。",
"tidy": {
"code": "plot(x = taylor)",
"named": true
}
},
{
"k": "wineind",
"f": "wineind",
"lv": 0,
"zh": "澳洲葡萄酒總銷售量",
"what": "1980 年 1 月到 1994 年 8 月的月資料，算的是一公升以下的瓶裝。",
"see": "用 tsdisplay() 一次看三張圖。",
"tidy": {
"code": "tsdisplay(x = wineind)",
"named": true
}
},
{
"k": "woolyrnq",
"f": "woolyrnq",
"lv": 0,
"zh": "澳洲每季毛線產量",
"what": "1965 年 3 月到 1994 年 9 月的季資料，單位是公噸。",
"see": "用 tsdisplay() 一次看三張圖。",
"tidy": {
"code": "tsdisplay(x = woolyrnq)",
"named": true
}
}
]
};
