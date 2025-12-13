"""
Neural Network training for disease prediction
Optimized for GPU (RTX 3050) training
"""
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
import json
import pickle
from tqdm import tqdm
import time

# Check GPU availability
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
print(f"🖥️  Using device: {device}")
if torch.cuda.is_available():
    print(f"   GPU: {torch.cuda.get_device_name(0)}")
    print(f"   Memory: {torch.cuda.get_device_properties(0).total_memory / 1024**3:.1f} GB")


class DiseaseDataset(Dataset):
    """Custom Dataset for disease-symptom data"""

    def __init__(self, X, y):
        self.X = torch.FloatTensor(X)
        self.y = torch.LongTensor(y)

    def __len__(self):
        return len(self.X)

    def __getitem__(self, idx):
        return self.X[idx], self.y[idx]


class DiseaseClassifier(nn.Module):
    """
    Neural Network for multi-class disease classification
    Architecture: Input -> FC1 -> ReLU -> Dropout -> FC2 -> ReLU -> Dropout -> FC3 -> Output
    """

    def __init__(self, input_size, hidden_size1, hidden_size2, num_classes, dropout=0.3):
        super(DiseaseClassifier, self).__init__()

        self.fc1 = nn.Linear(input_size, hidden_size1)
        self.bn1 = nn.BatchNorm1d(hidden_size1)
        self.relu1 = nn.ReLU()
        self.dropout1 = nn.Dropout(dropout)

        self.fc2 = nn.Linear(hidden_size1, hidden_size2)
        self.bn2 = nn.BatchNorm1d(hidden_size2)
        self.relu2 = nn.ReLU()
        self.dropout2 = nn.Dropout(dropout)

        self.fc3 = nn.Linear(hidden_size2, hidden_size2 // 2)
        self.bn3 = nn.BatchNorm1d(hidden_size2 // 2)
        self.relu3 = nn.ReLU()
        self.dropout3 = nn.Dropout(dropout)

        self.fc4 = nn.Linear(hidden_size2 // 2, num_classes)

    def forward(self, x):
        x = self.fc1(x)
        x = self.bn1(x)
        x = self.relu1(x)
        x = self.dropout1(x)

        x = self.fc2(x)
        x = self.bn2(x)
        x = self.relu2(x)
        x = self.dropout2(x)

        x = self.fc3(x)
        x = self.bn3(x)
        x = self.relu3(x)
        x = self.dropout3(x)

        x = self.fc4(x)
        return x


def load_and_prepare_data():
    """Load CSV and prepare data for training"""
    print("\n📊 Loading dataset...")

    df = pd.read_csv('../Disease and symptoms dataset.csv')

    print(f"✓ Loaded {len(df)} samples")
    print(f"✓ Features: {len(df.columns) - 1} symptoms")
    print(f"✓ Unique diseases: {df['diseases'].nunique()}")

    # Separate features and labels
    X = df.iloc[:, 1:].values  # All symptom columns
    y = df.iloc[:, 0].values   # Disease names (keep as strings!)

    # DON'T encode yet - return raw disease names for filtering
    print(f"\n✓ Loaded {len(np.unique(y))} unique diseases")

    # Save symptom names
    symptom_names = df.columns[1:].tolist()
    with open('symptoms_list.json', 'w') as f:
        json.dump(symptom_names, f, indent=2)
    print("✓ Saved symptoms_list.json")

    # Return features and disease names (as strings, not encoded)
    return X, y


def train_model(model, train_loader, val_loader, criterion, optimizer, num_epochs=50):
    """Train the neural network"""
    print(f"\n🚀 Starting training for {num_epochs} epochs...")
    print(f"   Batch size: {train_loader.batch_size}")
    print(f"   Training samples: {len(train_loader.dataset)}")
    print(f"   Validation samples: {len(val_loader.dataset)}\n")

    best_val_acc = 0.0
    train_losses = []
    val_accuracies = []

    start_time = time.time()

    for epoch in range(num_epochs):
        # Training phase
        model.train()
        train_loss = 0.0
        train_correct = 0
        train_total = 0

        train_pbar = tqdm(train_loader, desc=f'Epoch {epoch+1}/{num_epochs} [Train]')
        for inputs, labels in train_pbar:
            inputs, labels = inputs.to(device), labels.to(device)

            # Forward pass
            optimizer.zero_grad()
            outputs = model(inputs)
            loss = criterion(outputs, labels)

            # Backward pass
            loss.backward()
            optimizer.step()

            # Statistics
            train_loss += loss.item()
            _, predicted = torch.max(outputs.data, 1)
            train_total += labels.size(0)
            train_correct += (predicted == labels).sum().item()

            train_pbar.set_postfix({'loss': f'{loss.item():.4f}'})

        avg_train_loss = train_loss / len(train_loader)
        train_acc = 100 * train_correct / train_total

        # Validation phase
        model.eval()
        val_correct = 0
        val_total = 0

        with torch.no_grad():
            for inputs, labels in val_loader:
                inputs, labels = inputs.to(device), labels.to(device)
                outputs = model(inputs)
                _, predicted = torch.max(outputs.data, 1)
                val_total += labels.size(0)
                val_correct += (predicted == labels).sum().item()

        val_acc = 100 * val_correct / val_total

        print(f'Epoch {epoch+1}/{num_epochs} - '
              f'Train Loss: {avg_train_loss:.4f} - '
              f'Train Acc: {train_acc:.2f}% - '
              f'Val Acc: {val_acc:.2f}%')

        # Save best model
        if val_acc > best_val_acc:
            best_val_acc = val_acc
            torch.save(model.state_dict(), 'disease_model_best.pth')
            print(f'✓ Saved best model (Val Acc: {val_acc:.2f}%)')

        train_losses.append(avg_train_loss)
        val_accuracies.append(val_acc)

    elapsed_time = time.time() - start_time
    print(f"\n✅ Training complete!")
    print(f"   Time elapsed: {elapsed_time/60:.1f} minutes")
    print(f"   Best validation accuracy: {best_val_acc:.2f}%")

    return train_losses, val_accuracies, best_val_acc


def main():
    print("="*60)
    print("  Disease Prediction Neural Network Training")
    print("="*60)

    # Load and prepare data (returns disease names as strings, not encoded)
    X, y = load_and_prepare_data()

    # Filter out classes with too few samples (< 3) for proper splitting
    print("\n🔍 Filtering rare diseases...")
    from collections import Counter
    class_counts = Counter(y)
    rare_classes = [cls for cls, count in class_counts.items() if count < 3]

    if rare_classes:
        print(f"   Removing {len(rare_classes)} diseases with < 3 samples")
        # Keep only samples with >= 3 occurrences (y is still disease name strings)
        mask = np.array([y_val not in rare_classes for y_val in y])
        X = X[mask]
        y = y[mask]
        print(f"✓ Filtered to {len(np.unique(y))} diseases")

    # NOW encode the disease names to integers (after filtering)
    print("\n📝 Encoding disease labels...")
    label_encoder = LabelEncoder()
    y = label_encoder.fit_transform(y)

    # Save label encoder
    with open('label_encoder.pkl', 'wb') as f:
        pickle.dump(label_encoder, f)
    print(f"✓ Encoded and saved {len(label_encoder.classes_)} disease classes")

    # Split data
    print("\n📦 Splitting data...")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    X_train, X_val, y_train, y_val = train_test_split(
        X_train, y_train, test_size=0.1, random_state=42, stratify=y_train
    )

    print(f"✓ Training set: {len(X_train)} samples")
    print(f"✓ Validation set: {len(X_val)} samples")
    print(f"✓ Test set: {len(X_test)} samples")

    # Create datasets and dataloaders
    train_dataset = DiseaseDataset(X_train, y_train)
    val_dataset = DiseaseDataset(X_val, y_val)
    test_dataset = DiseaseDataset(X_test, y_test)

    batch_size = 256  # Optimized for GPU
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True, num_workers=4)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False, num_workers=4)
    test_loader = DataLoader(test_dataset, batch_size=batch_size, shuffle=False, num_workers=4)

    # Initialize model
    input_size = X.shape[1]  # Number of symptoms
    hidden_size1 = 512
    hidden_size2 = 256
    num_classes = len(label_encoder.classes_)

    print(f"\n🧠 Building neural network...")
    print(f"   Architecture: {input_size} -> {hidden_size1} -> {hidden_size2} -> {hidden_size2//2} -> {num_classes}")

    model = DiseaseClassifier(
        input_size=input_size,
        hidden_size1=hidden_size1,
        hidden_size2=hidden_size2,
        num_classes=num_classes,
        dropout=0.3
    ).to(device)

    print(f"✓ Model created with {sum(p.numel() for p in model.parameters())} parameters")

    # Loss and optimizer
    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.parameters(), lr=0.001, weight_decay=1e-5)

    # Train model
    train_losses, val_accuracies, best_val_acc = train_model(
        model, train_loader, val_loader, criterion, optimizer, num_epochs=50
    )

    # Test final model
    print("\n🧪 Testing final model...")
    model.load_state_dict(torch.load('disease_model_best.pth'))
    model.eval()

    test_correct = 0
    test_total = 0

    with torch.no_grad():
        for inputs, labels in tqdm(test_loader, desc='Testing'):
            inputs, labels = inputs.to(device), labels.to(device)
            outputs = model(inputs)
            _, predicted = torch.max(outputs.data, 1)
            test_total += labels.size(0)
            test_correct += (predicted == labels).sum().item()

    test_acc = 100 * test_correct / test_total
    print(f"\n🎯 Final Test Accuracy: {test_acc:.2f}%")

    # Save model info
    model_info = {
        'input_size': input_size,
        'hidden_size1': hidden_size1,
        'hidden_size2': hidden_size2,
        'num_classes': num_classes,
        'dropout': 0.3,
        'test_accuracy': test_acc,
        'num_symptoms': input_size,
        'num_diseases': num_classes
    }

    with open('model_info.json', 'w') as f:
        json.dump(model_info, f, indent=2)
    print("✓ Saved model_info.json")

    print("\n" + "="*60)
    print("  Training Complete!")
    print("="*60)
    print(f"  Model file: disease_model_best.pth")
    print(f"  Test accuracy: {test_acc:.2f}%")
    print("="*60)


if __name__ == "__main__":
    main()
