const fs = require("fs");
const csv = require("csv-parser");
const { BloomFilter } = require("bloom-filters");

const urls = [];

// Function to test different Bloom filter configurations
function testBloomFilterConfiguration(urls, size, hashFunctions) {
  const filter = new BloomFilter(size, hashFunctions);

  // Add all URLs to the filter
  urls.forEach((url) => filter.add(url));

  // Test with 200 URLs
  const testUrls = generateRandomTestUrls(urls, 200);

  let truePositives = 0;
  let falsePositives = 0;
  let trueNegatives = 0;
  let falseNegatives = 0;

  // Timing measurements
  const startTime = process.hrtime();
  let totalSearchTime = 0;

  // Warm up the JIT compiler with a few searches
  for (let i = 0; i < 1000; i++) {
    filter.has(testUrls[0]);
  }

  testUrls.forEach((url) => {
    const searchStart = process.hrtime();
    const exists = filter.has(url);
    const searchEnd = process.hrtime(searchStart);
    totalSearchTime += searchEnd[0] * 1e9 + searchEnd[1]; // Convert to nanoseconds

    const actuallyExists = urls.includes(url);

    if (exists && actuallyExists) truePositives++;
    else if (exists && !actuallyExists) falsePositives++;
    else if (!exists && !actuallyExists) trueNegatives++;
    else if (!exists && actuallyExists) falseNegatives++;
  });

  const fpRate = falsePositives / (falsePositives + trueNegatives);
  const tpRate = truePositives / (truePositives + falseNegatives);

  const avgSearchTimeNs = totalSearchTime / testUrls.length;
  return {
    size,
    hashFunctions,
    truePositives,
    falsePositives,
    trueNegatives,
    falseNegatives,
    fpRate,
    tpRate,
    memoryKB: size / 8 / 1024, // Convert bits to KB
    avgSearchTimeNs, // Average search time in nanoseconds
    avgSearchTimeMs: avgSearchTimeNs / 1e6, // Average search time in milliseconds
  };
}

// Function to generate random URLs for testing
function generateRandomTestUrls(existingUrls, count) {
  const testUrls = [];
  // Add some existing URLs (50% of test cases)
  const existingCount = Math.floor(count / 2);
  const existingIndices = new Set();
  while (existingIndices.size < existingCount) {
    existingIndices.add(Math.floor(Math.random() * existingUrls.length));
  }
  existingIndices.forEach((index) => testUrls.push(existingUrls[index]));

  // Add some non-existing URLs (50% of test cases)
  const nonExistingDomains = [
    "example.com",
    "test.org",
    "sample.net",
    "mock.io",
    "fake.com",
    "nonexistent.org",
    "invalid.net",
    "dummy.com",
    "test.io",
    "demo.org",
  ];
  for (let i = testUrls.length; i < count; i++) {
    const randomPrefix = Math.random().toString(36).substring(7);
    const randomDomain =
      nonExistingDomains[Math.floor(Math.random() * nonExistingDomains.length)];
    testUrls.push(`${randomPrefix}.${randomDomain}`);
  }
  return testUrls;
}

// Function to test the Bloom filter
function testBloomFilter(filter, testUrls, actualUrls) {
  console.log("\nTesting Bloom Filter with 200 URLs:");
  let truePositives = 0;
  let falsePositives = 0;
  let trueNegatives = 0;
  let falseNegatives = 0;

  testUrls.forEach((url) => {
    const exists = filter.has(url);
    const actuallyExists = actualUrls.includes(url);

    if (exists && actuallyExists) truePositives++;
    else if (exists && !actuallyExists) falsePositives++;
    else if (!exists && !actuallyExists) trueNegatives++;
    else if (!exists && actuallyExists) falseNegatives++;
  });

  console.log("Results:");
  console.log(`True Positives: ${truePositives}`);
  console.log(`False Positives: ${falsePositives}`);
  console.log(`True Negatives: ${trueNegatives}`);
  console.log(`False Negatives: ${falseNegatives}`);
  console.log(
    `Actual False Positive Rate: ${(
      falsePositives /
      (falsePositives + trueNegatives)
    ).toFixed(4)}`
  );
}

fs.createReadStream("url_list.csv")
  .pipe(
    csv({
      headers: false,
      skipLines: 0,
    })
  )
  .on("data", (data) => {
    const url = data[0];
    if (url) {
      urls.push(url);
    }
  })
  .on("end", () => {
    console.log(`Total URLs loaded: ${urls.length}`);
    console.log("\nTesting different Bloom filter configurations:");
    console.log("----------------------------------------");

    // Test different combinations of size and hash functions
    const sizes = [
      8000, // ~1KB - very small
      16000, // ~2KB - small
      32000, // ~4KB - medium-small
      64000, // ~8KB - medium
      128000, // ~16KB - large
    ];

    const hashFuncs = [3, 5, 7, 9, 11];
    const results = [];

    // Test all combinations
    sizes.forEach((size) => {
      hashFuncs.forEach((hashCount) => {
        results.push(testBloomFilterConfiguration(urls, size, hashCount));
      });
    });

    // Sort results by false positive rate
    results.sort((a, b) => a.fpRate - b.fpRate);

    // Print results in a table format
    console.log("\nResults (sorted by false positive rate):");
    console.log(
      "Size(bits)\tHash Funcs\tFP Rate\tTP Rate\tMemory(KB)\tAvg Search(μs)\tTP\tFP\tTN\tFN"
    );
    console.log(
      "------------------------------------------------------------------------------------------------"
    );

    results.forEach((r) => {
      console.log(
        `${r.size}\t\t${r.hashFunctions}\t\t${r.fpRate.toFixed(
          4
        )}\t${r.tpRate.toFixed(4)}\t${r.memoryKB.toFixed(2)}\t\t${(
          r.avgSearchTimeNs / 1000
        ).toFixed(3)}\t\t${r.truePositives}\t${r.falsePositives}\t${
          r.trueNegatives
        }\t${r.falseNegatives}`
      );
    });

    // Print analysis
    console.log("\nAnalysis:");
    const best = results[0];
    const worst = results[results.length - 1];

    console.log("\nBest Configuration:");
    console.log(`- Size: ${best.size} bits (${best.memoryKB.toFixed(2)} KB)`);
    console.log(`- Hash Functions: ${best.hashFunctions}`);
    console.log(`- False Positive Rate: ${(best.fpRate * 100).toFixed(2)}%`);
    console.log(`- True Positive Rate: ${(best.tpRate * 100).toFixed(2)}%`);
    console.log(
      `- Average Search Time: ${(best.avgSearchTimeNs / 1000).toFixed(3)} μs`
    );

    console.log("\nWorst Configuration:");
    console.log(`- Size: ${worst.size} bits (${worst.memoryKB.toFixed(2)} KB)`);
    console.log(`- Hash Functions: ${worst.hashFunctions}`);
    console.log(`- False Positive Rate: ${(worst.fpRate * 100).toFixed(2)}%`);
    console.log(`- True Positive Rate: ${(worst.tpRate * 100).toFixed(2)}%`);
    console.log(
      `- Average Search Time: ${(worst.avgSearchTimeNs / 1000).toFixed(3)} μs`
    );

    // Calculate average metrics for different size categories
    console.log("\nSize-based Analysis:");
    sizes.forEach((size) => {
      const sizeResults = results.filter((r) => r.size === size);
      const avgFPRate =
        sizeResults.reduce((acc, r) => acc + r.fpRate, 0) / sizeResults.length;
      const avgSearchTime =
        sizeResults.reduce((acc, r) => acc + r.avgSearchTimeNs, 0) /
        sizeResults.length;
      console.log(`\nSize ${size} bits (${(size / 8 / 1024).toFixed(2)} KB):`);
      console.log(
        `- Average False Positive Rate: ${(avgFPRate * 100).toFixed(2)}%`
      );
      console.log(
        `- Average Search Time: ${(avgSearchTime / 1000).toFixed(3)} μs`
      );
      console.log(
        `- Best Hash Functions: ${
          sizeResults.reduce((acc, r) => (r.fpRate < acc.fpRate ? r : acc))
            .hashFunctions
        }`
      );
    });
  })
  .on("error", (error) => {
    console.error("Error reading CSV file:", error.message);
  });
