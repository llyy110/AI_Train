
package com.tmri.tfc.webservice;

import java.math.BigInteger;
import javax.xml.bind.JAXBElement;
import javax.xml.bind.annotation.XmlAccessType;
import javax.xml.bind.annotation.XmlAccessorType;
import javax.xml.bind.annotation.XmlElementRef;
import javax.xml.bind.annotation.XmlType;

/**
 * <p>
 * Java class for start_training complex type.
 * 
 * <p>
 * The following schema fragment specifies the expected content contained within
 * this class.
 * 
 * <pre>
 * &lt;complexType name="start_training">
 *   &lt;complexContent>
 *     &lt;restriction base="{http://www.w3.org/2001/XMLSchema}anyType">
 *       &lt;sequence>
 *         &lt;element name="model_type" type="{http://www.w3.org/2001/XMLSchema}string" minOccurs="0"/>
 *         &lt;element name="hidden_layer_sizes" type="{http://www.w3.org/2001/XMLSchema}integer" minOccurs="0"/>
 *         &lt;element name="max_iter" type="{http://www.w3.org/2001/XMLSchema}integer" minOccurs="0"/>
 *         &lt;element name="learning_rate" type="{http://www.w3.org/2001/XMLSchema}float" minOccurs="0"/>
 *         &lt;element name="filename" type="{http://www.w3.org/2001/XMLSchema}string" minOccurs="0"/>
 *       &lt;/sequence>
 *     &lt;/restriction>
 *   &lt;/complexContent>
 * &lt;/complexType>
 * </pre>
 * 
 * 
 */
@XmlAccessorType(XmlAccessType.FIELD)
@XmlType(name = "start_training", propOrder = { "modelType", "hiddenLayerSizes", "maxIter", "learningRate",
		"filename" })
public class StartTraining {

	@XmlElementRef(name = "model_type", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class)
	protected JAXBElement<String> modelType;
	@XmlElementRef(name = "hidden_layer_sizes", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class)
	protected JAXBElement<BigInteger> hiddenLayerSizes;
	@XmlElementRef(name = "max_iter", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class)
	protected JAXBElement<BigInteger> maxIter;
	@XmlElementRef(name = "learning_rate", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class)
	protected JAXBElement<Float> learningRate;
	@XmlElementRef(name = "filename", namespace = "http://webservice.tfc.tmri.com", type = JAXBElement.class)
	protected JAXBElement<String> filename;

	/**
	 * Gets the value of the modelType property.
	 * 
	 * @return possible object is {@link JAXBElement }{@code <}{@link String
	 *         }{@code >}
	 * 
	 */
	public JAXBElement<String> getModelType() {
		return modelType;
	}

	/**
	 * Sets the value of the modelType property.
	 * 
	 * @param value
	 *            allowed object is {@link JAXBElement }{@code <}{@link String
	 *            }{@code >}
	 * 
	 */
	public void setModelType(JAXBElement<String> value) {
		this.modelType = ((JAXBElement<String>) value);
	}

	/**
	 * Gets the value of the hiddenLayerSizes property.
	 * 
	 * @return possible object is {@link JAXBElement }{@code <}{@link BigInteger
	 *         }{@code >}
	 * 
	 */
	public JAXBElement<BigInteger> getHiddenLayerSizes() {
		return hiddenLayerSizes;
	}

	/**
	 * Sets the value of the hiddenLayerSizes property.
	 * 
	 * @param value
	 *            allowed object is {@link JAXBElement
	 *            }{@code <}{@link BigInteger }{@code >}
	 * 
	 */
	public void setHiddenLayerSizes(JAXBElement<BigInteger> value) {
		this.hiddenLayerSizes = ((JAXBElement<BigInteger>) value);
	}

	/**
	 * Gets the value of the maxIter property.
	 * 
	 * @return possible object is {@link JAXBElement }{@code <}{@link BigInteger
	 *         }{@code >}
	 * 
	 */
	public JAXBElement<BigInteger> getMaxIter() {
		return maxIter;
	}

	/**
	 * Sets the value of the maxIter property.
	 * 
	 * @param value
	 *            allowed object is {@link JAXBElement
	 *            }{@code <}{@link BigInteger }{@code >}
	 * 
	 */
	public void setMaxIter(JAXBElement<BigInteger> value) {
		this.maxIter = ((JAXBElement<BigInteger>) value);
	}

	/**
	 * Gets the value of the learningRate property.
	 * 
	 * @return possible object is {@link JAXBElement }{@code <}{@link Float
	 *         }{@code >}
	 * 
	 */
	public JAXBElement<Float> getLearningRate() {
		return learningRate;
	}

	/**
	 * Sets the value of the learningRate property.
	 * 
	 * @param value
	 *            allowed object is {@link JAXBElement }{@code <}{@link Float
	 *            }{@code >}
	 * 
	 */
	public void setLearningRate(JAXBElement<Float> value) {
		this.learningRate = ((JAXBElement<Float>) value);
	}

	/**
	 * Gets the value of the filename property.
	 * 
	 * @return possible object is {@link JAXBElement }{@code <}{@link String
	 *         }{@code >}
	 * 
	 */
	public JAXBElement<String> getFilename() {
		return filename;
	}

	/**
	 * Sets the value of the filename property.
	 * 
	 * @param value
	 *            allowed object is {@link JAXBElement }{@code <}{@link String
	 *            }{@code >}
	 * 
	 */
	public void setFilename(JAXBElement<String> value) {
		this.filename = ((JAXBElement<String>) value);
	}

}
