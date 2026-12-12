import json
import unittest
import numpy as np
import torch

from tensor_lens.inspection import inspect_value


class InspectionTests(unittest.TestCase):
    def test_scalar_vector_empty(self):
        self.assertEqual(inspect_value(torch.tensor(3.5))["values"], [[3.5]])
        self.assertEqual(inspect_value(torch.arange(4))["values"], [[0,1,2,3]])
        self.assertEqual(inspect_value(torch.empty(2,0,4))["values"], [])
        self.assertEqual(inspect_value(np.empty((0,)))["values"], [])

    def test_bounded_paging(self):
        x = torch.arange(10000).reshape(100,100)
        result = inspect_value(x, {"row_start": 20, "col_start": 30})
        self.assertEqual(len(result["values"]), 16)
        self.assertEqual(len(result["values"][0]), 16)
        self.assertEqual(result["values"][0][0], 2030)
        self.assertTrue(result["partial"])

    def test_arbitrary_axes_and_high_rank(self):
        x = np.arange(120).reshape(2,3,4,5)
        result = inspect_value(x, {"row_axis":3, "col_axis":0,"fixed":[0,2,1,0]})
        self.assertEqual(result["values"], x[:,2,1,:].T.tolist())
        with self.assertRaises(ValueError):
            inspect_value(x, {"row_axis":1,"col_axis":1})

    def test_non_finite_complex_boolean_are_json_safe(self):
        for value in [torch.tensor([float('nan'),float('inf'),float('-inf')]),
                      torch.tensor([1+2j]), torch.tensor([True,False]),
                      np.array([float('nan')])]:
            json.dumps(inspect_value(value), allow_nan=False)

    def test_large_integer_values_keep_exact_precision(self):
        self.assertEqual(inspect_value(torch.tensor([2**63-1], dtype=torch.int64))["values"], [[str(2**63-1)]])

    def test_autograd_and_quantization_preserved(self):
        x = torch.tensor([1.,2.], requires_grad=True)
        loss = (x*x).sum()
        inspect_value(x)
        loss.backward()
        self.assertEqual(inspect_value(x.grad)["values"], [[2.,4.]])
        self.assertTrue(x.requires_grad)
        q = torch.quantize_per_tensor(torch.tensor([1.,2.]), .1, 0, torch.quint8)
        self.assertEqual(inspect_value(q)["values"], [[1.,2.]])

    def test_sparse_and_meta_metadata_without_densification(self):
        sparse = torch.sparse_coo_tensor([[0],[1]], [3.], (100000,100000))
        self.assertIn("notice", inspect_value(sparse))
        self.assertIn("notice", inspect_value(torch.empty((2,3),device='meta')))


if __name__ == "__main__":
    unittest.main()
