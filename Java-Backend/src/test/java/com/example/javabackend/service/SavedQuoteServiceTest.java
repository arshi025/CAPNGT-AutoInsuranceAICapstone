package com.example.javabackend.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SavedQuoteServiceTest {

    @Test
    void copyNameAppendsSuffix() {
        assertThat(SavedQuoteService.copyName("Family car")).isEqualTo("Family car (copy)");
    }

    @Test
    void copyNameTruncatesToOneHundredCharacters() {
        String name = "a".repeat(100);
        String copy = SavedQuoteService.copyName(name);
        assertThat(copy).hasSize(100).endsWith(" (copy)");
    }

    @Test
    void copyNameDoesNotSplitSurrogatePairs() {
        // 92 ASCII chars followed by an emoji (2 UTF-16 chars) puts the high surrogate at index 92.
        String name = "b".repeat(92) + "🚗" + "tail";
        String copy = SavedQuoteService.copyName(name);
        assertThat(copy).isEqualTo("b".repeat(92) + " (copy)");
        assertThat(copy.length()).isLessThanOrEqualTo(100);
    }
}
