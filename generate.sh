#!/bin/bash
# A股日报 - 自动生成脚本
# 用法: 每天早上运行一次，或由 launchd 定时调用

PROJECT_DIR="$HOME/Desktop/astock-daily"
LOG_FILE="$PROJECT_DIR/generate.log"

echo "========================================" >> "$LOG_FILE"
echo "$(date '+%Y-%m-%d %H:%M:%S') 开始生成A股日报" >> "$LOG_FILE"

cd "$PROJECT_DIR"

# 使用 Claude Code 的 --print 模式自动执行生成任务
/usr/local/bin/claude --print "你是A股日报的自动生成助手。请严格按以下步骤执行：

## 步骤1: 获取原始数据
用 curl 抓取以下财经网站（通过 Jina Reader），每个只取前400行即可：
- curl -s 'https://r.jina.ai/https://finance.sina.com.cn/stock/' | head -400
- curl -s 'https://r.jina.ai/https://finance.eastmoney.com/' | head -400
- curl -s 'https://r.jina.ai/https://wallstreetcn.com/news/global' | head -400
- curl -s 'https://r.jina.ai/https://www.cls.cn/telegraph' | head -400
- curl -s 'https://r.jina.ai/https://finance.sina.com.cn/stock/usstock/' | head -400

## 步骤2: 用 Python 生成 JSON 日报文件
根据获取到的内容，用 Python 的 json.dump() 生成一个 JSON 文件。

JSON 结构要求（严格按此格式）：
{
  \"date\": \"YYYY-MM-DD\"（今天日期）,
  \"generatedAt\": \"ISO-8601时间戳\",
  \"version\": 1,
  \"hotNews\": [10条最重要的A股新闻，每条: rank, title, summary(中文), category, relatedStocks(数组), impact(positive/negative/neutral), source, url],
  \"globalMarkets\": [12+个隔夜市场指标，每条: name, value, change, direction(up/down)],
  \"researchReports\": [5-10条投行研报观点，每条: institution, title, summary, rating, targetStocks, sector],
  \"marketSentiment\": {summary(2-3句), aShareOutlook(偏多/偏空/中性), keyFactors(数组)}
}

关键规则：
- JSON字符串值中绝对不要用ASCII双引号，中文引号用「」
- 热闻必须去重，不要重复内容
- 研报包含国内外知名机构
- 所有内容用简体中文

写入两个文件：
1. data/index.json（覆盖）
2. data/archive/YYYY-MM-DD.json（用今天日期）

用 python3 -c 执行 json.dump 写入，确保 JSON 格式100%正确。

## 步骤3: Git 提交并推送
cd $PROJECT_DIR
git add data/index.json data/archive/
git commit -m \"日报 $(date +%Y-%m-%d): A股日报自动生成\"
git push origin main

## 重要
- 如果某个数据源抓取失败就跳过，不要停下来
- 一定要确保 JSON 文件写入成功
- 一定要 git push 成功" 2>&1 | tail -20 >> "$LOG_FILE"

echo "$(date '+%Y-%m-%d %H:%M:%S') 生成完成" >> "$LOG_FILE"
