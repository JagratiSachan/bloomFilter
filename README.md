# URL Bloom Filter Analysis

This project implements and analyzes Bloom filters for URL storage and lookup, comparing different configurations for optimal performance.

## Overview

The project reads URLs from a CSV file and tests various Bloom filter configurations with different sizes and hash functions to find the optimal balance between memory usage, search performance, and false positive rates.

## Project Structure

- `readUrls.js` - Main script that implements Bloom filter analysis
- `url_list.csv` - Input file containing URLs to test
- `package.json` - Project dependencies and configuration

## Dependencies

- Node.js
- npm packages:
  - csv-parser
  - bloom-filters

## Installation

```bash
npm install
```

## Usage

Run the analysis:
```bash
node readUrls.js
```

## Performance Analysis Results

### Best Configuration
- Size: 16,000 bits (1.95 KB)
- Hash Functions: 11
- False Positive Rate: 0.00%
- True Positive Rate: 100.00%
- Average Search Time: ~9.7 μs

### Memory vs Performance Trade-offs

1. Small Size (8KB)
   - False Positive Rate: ~19.80%
   - Average Search Time: ~11.0 μs

2. Medium Size (16KB)
   - False Positive Rate: ~2.80%
   - Average Search Time: ~10.9 μs

3. Large Size (32KB+)
   - False Positive Rate: 0.00%
   - Average Search Time: ~10.4-11.5 μs

## Key Findings

1. Optimal configuration achieves perfect accuracy with minimal memory
2. Search time remains consistent across different configurations
3. Larger filter sizes don't significantly impact search performance
4. Hash function count has minimal impact on search time

## License

ISC