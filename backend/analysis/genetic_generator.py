import sys
import json
import random
import numpy as np

def genetic_algorithm(total_numbers, pick_count, stats, quantity=1):
    # Stats is a dict: {number: {aiScore: X, frequency: Y, ...}}
    
    # Pre-calculate fitness components
    # Map numbers to their scores for O(1) access
    scores = {int(n): float(s.get('aiScore', 0)) for n, s in stats.items()}
    
    # Range of numbers: 1 to total_numbers
    all_num_range = list(range(1, total_numbers + 1))
    
    # Constants for Golden Zone
    avg_num = (1 + total_numbers) / 2
    expected_sum = avg_num * pick_count
    sum_range = (expected_sum * 0.8, expected_sum * 1.2)
    
    def calculate_fitness(numbers):
        # 1. AI Score Sum
        score_sum = sum(scores.get(n, 0) for n in numbers)
        
        # 2. Constraints (Penalties)
        penalty = 0
        
        # Sum constraint
        s = sum(numbers)
        if s < sum_range[0] or s > sum_range[1]:
            penalty += abs(s - expected_sum) * 0.5
            
        # Parity constraint (ideal is ~50/50)
        evens = len([n for n in numbers if n % 2 == 0])
        ideal_evens = pick_count // 2
        penalty += abs(evens - ideal_evens) * 10
        
        # Consecutive penalty
        sorted_nums = sorted(numbers)
        consecutives = 0
        for i in range(len(sorted_nums) - 1):
            if sorted_nums[i] == sorted_nums[i+1] - 1:
                consecutives += 1
        if consecutives > 2:
            penalty += (consecutives - 2) * 20

        # Fitness = Score - Penalty
        return max(0.1, score_sum - penalty)

    def mutate(numbers):
        # Swap one number with a random one
        new_nums = list(numbers)
        idx_to_remove = random.randint(0, pick_count - 1)
        
        # Get a number not already in set
        pool = list(set(all_num_range) - set(new_nums))
        if pool:
            new_nums[idx_to_remove] = random.choice(pool)
        return new_nums

    def crossover(parent1, parent2):
        # Mix numbers and pick unique set
        combined = list(set(parent1) | set(parent2))
        random.shuffle(combined)
        return combined[:pick_count]

    # Initialize Population
    pop_size = 50
    generations = 100
    population = []
    for _ in range(pop_size):
        population.append(random.sample(all_num_range, pick_count))
    
    # Evolution Loop
    for _ in range(generations):
        # Sort by fitness
        population = sorted(population, key=calculate_fitness, reverse=True)
        
        # Select best 10 (Elitism)
        new_pop = population[:10]
        
        # Fill rest with crossover and mutation
        while len(new_pop) < pop_size:
            if random.random() < 0.7:
                p1, p2 = random.sample(population[:20], 2)
                child = crossover(p1, p2)
            else:
                p = random.choice(population[:20])
                child = mutate(p)
            
            # Ensure unique numbers
            if len(set(child)) == pick_count:
                new_pop.append(child)
        
        population = new_pop

    # Return top 'quantity' results
    best_results = sorted(population, key=calculate_fitness, reverse=True)[:quantity]
    return [sorted(res) for res in best_results]

if __name__ == "__main__":
    # Expecting JSON input: {"total": 60, "pick": 6, "stats": {...}, "quantity": 1}
    try:
        input_data = json.loads(sys.stdin.read())
        total = input_data['total']
        pick = input_data['pick']
        stats = input_data['stats']
        qty = input_data.get('quantity', 1)
        
        results = genetic_algorithm(total, pick, stats, qty)
        print(json.dumps(results))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
